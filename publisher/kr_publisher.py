#!/usr/bin/env python3
"""KR30/KR31 Instagram publisher - official Instagram API with Instagram Login only.

The access token is NEVER stored or passed here. The session's network proxy injects
`Authorization: Bearer <token>` for graph.instagram.com (saved by the owner through the
secure credential form). This script sends a placeholder that the proxy replaces.

Commands:
  verify                       identity + profile-website check, binds allowlist on first run
  run-slot [--now ISO]         publish items due in the current slot (never early, never bulk catch-up)
  reconcile                    match AMBIGUOUS/IN_FLIGHT items against the account's real media
  insights [--date YYYY-MM-DD] collect available metrics for that day's published items
  status                       print the log summary

Safety:
  * state/STOP exists        -> no publishing at all
  * account id/username differ from allowlist -> abort
  * item approval != APPROVED -> skipped
  * slot older than GRACE    -> MISSED (owner decides on reschedule), never auto catch-up
  * publish error/timeout    -> AMBIGUOUS, stop; only a reconcile that proves absence allows ONE retry
  * no publishing after campaign end
"""
import argparse, json, os, sys, time, urllib.request, urllib.parse, urllib.error
from datetime import datetime, timezone, timedelta

HERE = os.path.dirname(os.path.abspath(__file__))
API = os.environ.get("KR_API_BASE", "https://graph.instagram.com/v23.0")
# "me" for Instagram Login tokens (graph.instagram.com); the numeric IG business account id for
# Facebook/Unified Login tokens (graph.facebook.com), e.g. KR_IG_USER_ID=1784...
IG = os.environ.get("KR_IG_USER_ID", "me")
IDF = "user_id" if IG == "me" else "id"
MEDIA_BASE = os.environ.get("KR_MEDIA_BASE_URL", "")      # approved public HTTPS host for media files
STATE = os.environ.get("KR_STATE_DIR", os.path.join(HERE, "state"))
# Global state dir: holds allowlist.json and the global STOP (KR30 STOP). Defaults to STATE.
GLOBAL_STATE = os.environ.get("KR_GLOBAL_STATE_DIR", STATE)
MANIFEST = os.environ.get("KR_MANIFEST", os.path.join(HERE, "manifest_kr31.json"))
APPROVED_BIO = "https://krugozor.eu/?utm_source=instagram&utm_medium=organic_social&utm_campaign=kr30&utm_content=bio"
GRACE = timedelta(minutes=int(os.environ.get("KR_GRACE_MIN", "20")))
LEAD = timedelta(minutes=int(os.environ.get("KR_LEAD_MIN", "15")))
POLL_LIMIT_S = int(os.environ.get("KR_POLL_LIMIT_S", "600"))
SLEEP = time.sleep


def now_utc(override=None):
    return datetime.fromisoformat(override).astimezone(timezone.utc) if override else datetime.now(timezone.utc)


def load(p, default):
    try:
        with open(p, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return default


def save(p, obj):
    tmp = p + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
    os.replace(tmp, p)


def log_event(item_id, event, **kw):
    rec = dict(ts=datetime.now(timezone.utc).isoformat(timespec="seconds"), id=item_id, event=event, **kw)
    with open(os.path.join(STATE, "events.jsonl"), "a", encoding="utf-8") as f:
        f.write(json.dumps(rec, ensure_ascii=False) + "\n")
    print(json.dumps(rec, ensure_ascii=False))


class ApiError(Exception):
    def __init__(self, msg, ambiguous=False, status=None):
        super().__init__(msg); self.ambiguous = ambiguous; self.status = status


def call(method, path, params=None, timeout=60):
    url = API + path
    data = None
    if method == "GET" and params:
        url += "?" + urllib.parse.urlencode(params)
    elif params:
        data = urllib.parse.urlencode(params).encode()
    req = urllib.request.Request(url, data=data, method=method,
                                 headers={"Authorization": "Bearer PROXY_INJECTED"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        body = e.read().decode(errors="replace")[:500]
        # 5xx on a write may have succeeded server-side -> ambiguous
        raise ApiError(f"HTTP {e.code}: {body}", ambiguous=(method == "POST" and e.code >= 500), status=e.code)
    except Exception as e:  # timeout / connection reset: ambiguous for writes
        raise ApiError(f"{type(e).__name__}: {e}", ambiguous=(method == "POST"))


def mask(s):
    s = str(s or "")
    return ("*" * max(0, len(s) - 4)) + s[-4:]


def stopped():
    """Namespace STOP (e.g. KR32 STOP) or global STOP (KR30 STOP) both halt publishing."""
    return os.path.exists(os.path.join(STATE, "STOP")) or os.path.exists(os.path.join(GLOBAL_STATE, "STOP"))


def identity_ok(manifest):
    me = call("GET", f"/{IG}", {"fields": f"{IDF},username,website"})
    allow = load(os.path.join(GLOBAL_STATE, "allowlist.json"), None)
    if allow is None:
        print("ALLOWLIST NOT BOUND. Run `verify --bind` after owner confirms the account.")
        return False, me
    if str(me.get(IDF)) != str(allow["ig_user_id"]) or me.get("username") != allow["username"]:
        log_event("-", "ACCOUNT_MISMATCH", seen_user=mask(me.get(IDF)), seen_username=me.get("username"))
        open(os.path.join(GLOBAL_STATE, "STOP"), "w").write("auto-stop: account mismatch\n")
        return False, me
    return True, me


def cmd_verify(a, manifest):
    me = call("GET", f"/{IG}", {"fields": f"{IDF},username,website,media_count"})
    out = dict(username=me.get("username"), user_id_masked=mask(me.get(IDF)), account_type=me.get("account_type"),
               website=me.get("website"), website_matches_approved=(me.get("website") == APPROVED_BIO),
               expected_username=manifest["account_allowlist"]["username"])
    print(json.dumps(out, ensure_ascii=False, indent=1))
    if a.bind:
        if me.get("username") != manifest["account_allowlist"]["username"]:
            sys.exit("REFUSING to bind: username differs from owner-confirmed username")
        save(os.path.join(GLOBAL_STATE, "allowlist.json"), dict(ig_user_id=str(me[IDF]), username=me["username"],
                                                          bound_at=datetime.now(timezone.utc).isoformat()))
        print("allowlist bound")


def media_url(asset):
    if not MEDIA_BASE.startswith("https://"):
        raise ApiError("KR_MEDIA_BASE_URL (approved public HTTPS media host) not configured")
    return MEDIA_BASE.rstrip("/") + "/" + asset


def create_container(it):
    p = {}
    if it["format"] == "post":
        p.update(image_url=media_url(it["asset"]), caption=it["caption"])
    elif it["format"] == "story":
        p.update(image_url=media_url(it["asset"]), media_type="STORIES")
    elif it["format"] == "reel":
        p.update(video_url=media_url(it["asset"]), media_type="REELS", caption=it["caption"], share_to_feed="true")
    elif it["format"] == "carousel":
        # ordered children first, each must be FINISHED, then the parent container
        kids = []
        for a in it["assets"]:
            cid = call("POST", f"/{IG}/media", {"image_url": media_url(a), "is_carousel_item": "true"})["id"]
            wait_ready(cid); kids.append(cid)
        if len(kids) != len(it["assets"]) or not 2 <= len(kids) <= 10:
            raise ApiError("carousel child count mismatch")
        p.update(media_type="CAROUSEL", children=",".join(kids), caption=it["caption"])
    else:
        raise ApiError("unknown format " + it["format"])
    return call("POST", f"/{IG}/media", p)["id"]


def wait_ready(cid):
    t0 = time.monotonic()
    while True:
        st = call("GET", f"/{cid}", {"fields": "status_code,status"})
        code = st.get("status_code")
        if code == "FINISHED":
            return
        if code in ("ERROR", "EXPIRED"):
            raise ApiError(f"container {code}: {st.get('status')}")
        if code == "PUBLISHED":
            raise ApiError("container already PUBLISHED", ambiguous=True)
        if time.monotonic() - t0 > POLL_LIMIT_S:
            raise ApiError("container not ready in time")
        SLEEP(10)


def find_remote(it, since):
    """Look for an already-published item on the account (duplicate guard)."""
    edge = f"/{IG}/stories" if it["format"] == "story" else f"/{IG}/media"
    res = call("GET", edge, {"fields": "id,caption,media_product_type,timestamp,permalink", "limit": 50})
    want = (it.get("caption") or "").strip()[:80]
    ptype = {"post": "FEED", "carousel": "FEED", "reel": "REELS", "story": "STORY"}[it["format"]]
    for m in res.get("data", []):
        ts = datetime.strptime(m["timestamp"], "%Y-%m-%dT%H:%M:%S%z")
        if ts < since or m.get("media_product_type") != ptype:
            continue
        if it["format"] == "story" or (m.get("caption") or "").strip()[:80] == want:
            return m
    return None


def publish_item(it, st, now_fn):
    rec = st.setdefault(it["id"], {"status": "PENDING", "attempts": 0})
    slot = datetime.fromisoformat(it["slot_utc"])
    if rec["status"] in ("PUBLISHED", "VERIFIED", "MISSED", "AMBIGUOUS", "FAILED_NEEDS_REVIEW", "CANCELLED_BY_OWNER"):
        return
    if it.get("approval") != "APPROVED":
        rec["status"] = "BLOCKED_PENDING_APPROVAL"; log_event(it["id"], "SKIP_NOT_APPROVED"); return
    if now_fn() > slot + GRACE:
        rec["status"] = "MISSED"; log_event(it["id"], "MISSED", slot=it["slot_utc"]); return
    if rec["attempts"] >= 2:
        rec["status"] = "FAILED_NEEDS_REVIEW"; log_event(it["id"], "RETRY_LIMIT"); return
    existing = find_remote(it, slot - timedelta(minutes=30))
    if existing:
        rec.update(status="PUBLISHED", media_id=existing["id"], permalink=existing.get("permalink"),
                   actual_utc=existing["timestamp"]); log_event(it["id"], "ALREADY_ON_ACCOUNT", media_id=existing["id"]); return
    rec["attempts"] += 1
    try:
        cid = create_container(it); rec["container_id"] = cid; log_event(it["id"], "CONTAINER_CREATED", container=cid)
        wait_ready(cid)
    except ApiError as e:
        rec["status"] = "FAILED_RETRYABLE" if not e.ambiguous else "AMBIGUOUS"
        rec["last_error"] = str(e)[:300]; log_event(it["id"], "PREPARE_FAILED", error=str(e)[:300]); return
    while now_fn() < slot:                      # never publish early
        SLEEP(min(30, max(1, (slot - now_fn()).total_seconds())))
    if stopped():
        rec["status"] = "CANCELLED_BY_OWNER"; log_event(it["id"], "STOP_BEFORE_PUBLISH"); return
    rec["status"] = "IN_FLIGHT"
    try:
        res = call("POST", f"/{IG}/media_publish", {"creation_id": cid})
    except ApiError as e:
        rec["status"] = "AMBIGUOUS" if e.ambiguous else "FAILED_RETRYABLE"
        rec["last_error"] = str(e)[:300]; log_event(it["id"], "PUBLISH_ERROR", error=str(e)[:300], ambiguous=e.ambiguous); return
    mid = res["id"]
    info = call("GET", f"/{mid}", {"fields": "id,permalink,timestamp,media_product_type"})
    rec.update(status="VERIFIED", media_id=mid, permalink=info.get("permalink"), actual_utc=info.get("timestamp"))
    log_event(it["id"], "PUBLISHED_VERIFIED", media_id=mid, permalink=info.get("permalink"))


def cmd_run_slot(a, manifest):
    if stopped():
        print("STOP present - nothing published"); return
    nowf = (lambda: now_utc(a.now)) if a.now else (lambda: now_utc())
    if nowf() > datetime.fromisoformat(manifest["end_brussels"]):
        print("campaign ended"); return
    ok, _ = identity_ok(manifest)
    if not ok:
        sys.exit("identity check failed - no publishing")
    sp = os.path.join(STATE, "publish_state.json"); st = load(sp, {})
    n = nowf()
    due = [i for i in manifest["items"] if datetime.fromisoformat(i["slot_utc"]) - LEAD <= n
           and st.get(i["id"], {}).get("status") not in ("PUBLISHED", "VERIFIED", "MISSED", "CANCELLED_BY_OWNER")]
    for it in due:
        if st.get(it["id"], {}).get("status") == "AMBIGUOUS":
            print(it["id"], "AMBIGUOUS - run reconcile first; not retrying"); continue
        if st.get(it["id"], {}).get("status") == "FAILED_RETRYABLE":
            st[it["id"]]["status"] = "PENDING"
        publish_item(it, st, nowf); save(sp, st)
        if st[it["id"]]["status"] == "AMBIGUOUS":
            print("stopping slot after ambiguous result"); break


def cmd_reconcile(a, manifest):
    ok, _ = identity_ok(manifest)
    if not ok:
        sys.exit("identity check failed")
    sp = os.path.join(STATE, "publish_state.json"); st = load(sp, {})
    for it in manifest["items"]:
        rec = st.get(it["id"])
        if not rec or rec["status"] not in ("AMBIGUOUS", "IN_FLIGHT"):
            continue
        slot = datetime.fromisoformat(it["slot_utc"])
        m = find_remote(it, slot - timedelta(minutes=30))
        if m:
            rec.update(status="VERIFIED", media_id=m["id"], permalink=m.get("permalink"), actual_utc=m["timestamp"])
            log_event(it["id"], "RECONCILED_FOUND", media_id=m["id"])
        else:
            rec["status"] = "FAILED_RETRYABLE"   # proven absent: one more attempt allowed while within grace
            log_event(it["id"], "RECONCILED_ABSENT")
    save(sp, st)


INSIGHTS = {"post": "reach,likes,comments,shares,saved,total_interactions,views",
            "reel": "reach,likes,comments,shares,saved,total_interactions,views",
            "story": "reach,replies,shares,total_interactions,views,navigation",
            "carousel": "reach,likes,comments,shares,saved,total_interactions,views"}


def cmd_insights(a, manifest):
    st = load(os.path.join(STATE, "publish_state.json"), {})
    day = a.date or datetime.now(timezone.utc).astimezone(timezone(timedelta(hours=1))).date().isoformat()
    rows = []
    for it in manifest["items"]:
        rec = st.get(it["id"], {})
        if not it["slot_brussels"].startswith(day) or not rec.get("media_id"):
            continue
        row = dict(id=it["id"], media_id=rec["media_id"])
        for metric in INSIGHTS[it["format"]].split(","):
            try:
                r = call("GET", f"/{rec['media_id']}/insights", {"metric": metric})
                row[metric] = r["data"][0]["values"][0]["value"] if r.get("data") else None
            except ApiError as e:
                row[metric] = None; row.setdefault("unavailable", []).append(metric)
        rows.append(row)
    acct = {}
    for metric in ("reach", "profile_views", "follows_and_unfollows", "website_clicks", "accounts_engaged"):
        try:
            since = int(datetime.fromisoformat(day + "T00:00:00+01:00").timestamp())
            r = call("GET", f"/{IG}/insights", {"metric": metric, "period": "day", "metric_type": "total_value",
                                              "since": since, "until": since + 86400})
            acct[metric] = r["data"][0].get("total_value", {}).get("value") if r.get("data") else None
        except ApiError:
            acct[metric] = None
    for key, bd in (("reach_by_follow_type", "follow_type"), ("reach_by_media_product_type", "media_product_type")):
        try:
            since = int(datetime.fromisoformat(day + "T00:00:00+01:00").timestamp())
            r = call("GET", f"/{IG}/insights", {"metric": "reach", "period": "day", "metric_type": "total_value",
                                                 "breakdown": bd, "since": since, "until": since + 86400})
            res = (r.get("data") or [{}])[0].get("total_value", {}).get("breakdowns", [{}])[0].get("results", [])
            acct[key] = {"/".join(x["dimension_values"]): x["value"] for x in res}
        except ApiError:
            acct[key] = None
    out = dict(date=day, collected_utc=datetime.now(timezone.utc).isoformat(timespec="seconds"), items=rows, account=acct)
    save(os.path.join(STATE, f"insights_{day}.json"), out)
    print(json.dumps(out, ensure_ascii=False, indent=1))


def cmd_discover(a, manifest):
    """Facebook/Unified-login tokens: list Instagram business accounts reachable by the token."""
    found = []
    for path, params in (("/me/accounts", {"fields": "name,instagram_business_account{id,username}"}),):
        try:
            for pg in call("GET", path, params).get("data", []):
                iba = pg.get("instagram_business_account")
                if iba:
                    found.append(dict(page=pg.get("name"), ig_username=iba.get("username"), ig_id_masked=mask(iba.get("id"))))
        except ApiError as e:
            print("discover:", path, str(e)[:200])
    print(json.dumps(found, ensure_ascii=False, indent=1))


def cmd_status(a, manifest):
    st = load(os.path.join(STATE, "publish_state.json"), {})
    from collections import Counter
    c = Counter(st.get(i["id"], {}).get("status", "PENDING") for i in manifest["items"])
    print(dict(c), "STOP" if stopped() else "")


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    v = sub.add_parser("verify"); v.add_argument("--bind", action="store_true")
    r = sub.add_parser("run-slot"); r.add_argument("--now")
    sub.add_parser("reconcile")
    i = sub.add_parser("insights"); i.add_argument("--date")
    sub.add_parser("status")
    sub.add_parser("discover")
    a = ap.parse_args()
    os.makedirs(STATE, exist_ok=True)
    manifest = load(MANIFEST, None)
    {"verify": cmd_verify, "run-slot": cmd_run_slot, "reconcile": cmd_reconcile,
     "insights": cmd_insights, "status": cmd_status, "discover": cmd_discover}[a.cmd](a, manifest)


if __name__ == "__main__":
    main()
