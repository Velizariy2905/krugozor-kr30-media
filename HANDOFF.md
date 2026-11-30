# KR30/KR31 handoff (written 2026-11-30 ~13:30, updated 14:10 Europe/Brussels)

**STATUS 14:10:** steps 1–7 of "Pending" are DONE in the original session.
- Identity is verified and bound; the website is OK.
- Containers were tested (FINISHED, not published).
- D18 = original.
- Scheduled tasks trig_01DphvMAJ65cYvDmtYTKUJCQ, trig_01GRn2znQt4QvTCd5VMKdDK1, trig_019bw1FBj5jMNd69qRkoDa2n and trig_01XYpLAVQnpzUxf2YA78wzMs fire into session_01R2MF2qmEbmASkG8NsLxs14.
- Only steps 8 (weekly reports) and 9 (STOP) remain ongoing.

This note lets a new Claude session continue the Krugozor KR30 Instagram campaign automation. The owner communicates in **Bulgarian**; reply in Bulgarian.

## Authorization (from the owner, KR30 and KR31)
- The owner approved the KR30 campaign for the official Krugozor Instagram account, **subject to account identity verification.**
- The owner authorized autonomous scheduling and publishing of the exact manifest items (`publisher/manifest_kr31.json`, 87 items, D02–D30), reading insights, keeping a log and safe retries.
- **Forbidden:**
  - ads or any spending;
  - follows, likes, comments or DMs;
  - extra posts, or posting after 29 Dec 2026;
  - changes to account identity, bio, password or security;
  - private APIs, cookies or browser scraping;
  - bulk catch-up of missed slots (the owner decides on reschedules);
  - Facebook crossposting.
- **Stop rules:** stop on an ambiguous publish result until reconciled, on an account mismatch, on an expired token, or on repeated failures. Never retry blindly.

## Done
- **D01** (30 Nov): Reel 20:00, Story 20:10 and Post 20:30 were scheduled **manually by the owner in Meta Business Suite**, Instagram only. They are **not** in the manifest. Never publish D01 via the API.
- **Media:** all approved files are in `media/` (commit 6cd36c3, pinned in `publisher/kr_config.env`).
- **Publisher:** `publisher/kr_publisher.py` passes 17/17 mock tests in both Instagram-login and Facebook-login modes.
- **Meta app:** "Krugozor KR30 Publisher" (Facebook-login API setup). The owner generated a long-lived **user** token with exactly these scopes: `pages_show_list`, `pages_read_engagement`, `business_management`, `instagram_basic`, `instagram_content_publish`, `instagram_manage_insights` (plus `public_profile`).
  - Granular scope: Page "Кръгозор" and IG business account id ending …9633 (full id in `kr_config.env`).
  - The token expires about 29 Jan 2027.
- **Token storage:** saved by the owner as a **network secret** on environment `krugozor-kr30-media`, host `graph.facebook.com`, header `Authorization: Bearer`. The script sends a placeholder that the proxy replaces. Never ask for the token in chat.

## Pending (in order)
1. **Load the config and test the token:**
   ```
   set -a; . publisher/kr_config.env; set +a
   python3 publisher/kr_publisher.py verify
   ```
   If this gives HTTP 401/403, wait a minute and retry once.
2. **Identity:** show the owner the username, the masked id and the `website` field. Earlier screens showed both `krugozor.eu` and `krigozor.eu`. Bind only after the owner replies "потвърждавам": `verify --bind`. If the confirmed username is not `krugozor.eu`, first update `account_allowlist.username` in the manifest.
3. **Website link:** the approved bio URL is in `APPROVED_BIO` in the script. If it differs, ask the owner to set it manually; the agent may not edit the profile.
4. **Reel media check:** raw.githubusercontent serves mp4 as `application/octet-stream`. Create **one** D02 reel container (create only, **do not publish**) and poll `status_code`. If it errors, switch reels to `https://cdn.jsdelivr.net/gh/Velizariy2905/krugozor-kr30-media@<sha>/media`. Containers expire unused.
5. **D18:** the owner has not yet approved the euro replacement (`media/replacements/`). Until "D18 одобрявам", D18_IG_REEL and D18_IG_STORY stay `PENDING_OWNER_APPROVAL` and are skipped. "оригинал" means switching those items back to `original_asset` and the original caption (`9 лв.`).
6. **Scheduler:** create scheduled tasks firing into the new session at 12:15, 17:15 and 19:45 Europe/Brussels, from 1 to 29 Dec. Each runs:
   ```
   python3 publisher/kr_publisher.py run-slot
   ```
   in the background; the script waits until the exact slot. After each run, commit `state/` to git.
   - **Deadline:** if this is not live before D02 12:30 on 1 Dec, ask the owner to schedule D02 in Business Suite and set the D02 items' `approval` to `MANUAL_OWNER`.
7. **Daily 21:30 task:** the old one (`trig_01XYpLAVQnpzUxf2YA78wzMs`) fires into the OLD session. Delete it and recreate it for the new session. It should run `insights` and `reconcile`, update the log and report to the owner.
8. **Weekly reports** on 6, 13, 20 and 27 Dec, plus a final one on 30 Dec. Recommend changes only; never change the schedule without owner approval.
9. **STOP:** "KR30 STOP" means:
   - create `state/STOP`, then commit and push;
   - disable all KR30 scheduled tasks;
   - remind the owner to cancel the D01 Business Suite items manually if they are still pending.
