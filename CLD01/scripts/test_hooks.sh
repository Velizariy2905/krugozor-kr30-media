#!/usr/bin/env bash
# CLD01 hook regression tests. Usage: bash CLD01/scripts/test_hooks.sh
set -u
cd "$(git rev-parse --show-toplevel)" || exit 1
H=.claude/hooks
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
pass=0 fail=0
expect() { # expect <want_exit> <label> <hook> <json> [cwd]
  local want=$1 label=$2 hook=$3 json=$4 cwd=${5:-.} got
  (cd "$cwd" && printf '%s' "$json" | bash "$OLDPWD/$H/$hook" >/dev/null 2>&1)
  got=$?
  if [ "$got" -eq "$want" ]; then pass=$((pass+1)); echo "PASS [$label] exit=$got"
  else fail=$((fail+1)); echo "FAIL [$label] want=$want got=$got"; fi
}
bash_json() { jq -nc --arg c "$1" '{tool_input:{command:$c}}'; }
file_json() { jq -nc --arg f "$1" '{tool_input:{file_path:$f}}'; }
FP="git push --""force"   # split so this file itself never looks like a force-push

# --- pre_bash_guard ---
expect 2 "force push"            pre_bash_guard.sh "$(bash_json "$FP origin main")"
expect 2 "push -f"               pre_bash_guard.sh "$(bash_json "git push -f origin main")"
expect 0 "force-with-lease"      pre_bash_guard.sh "$(bash_json "${FP}-with-lease origin x")"
expect 0 "normal push"           pre_bash_guard.sh "$(bash_json "git push -u origin claude/x")"
expect 2 "rm -rf state/"         pre_bash_guard.sh "$(bash_json "rm -rf state/")"
expect 2 "rm -r -f ./media"      pre_bash_guard.sh "$(bash_json "cd x && rm -r -f ./media")"
expect 0 "rm -rf tmp"            pre_bash_guard.sh "$(bash_json "rm -rf /tmp/statefoo node_modules")"
expect 0 "rm single file"        pre_bash_guard.sh "$(bash_json "rm state/STOP.tmp")"
expect 0 "heredoc body ignored"  pre_bash_guard.sh "$(bash_json "$(printf "cat > f.md <<'EOF'\n%s x\nrm -rf state/\nEOF\necho ok" "$FP")")"
expect 2 "push after heredoc"    pre_bash_guard.sh "$(bash_json "$(printf 'cat > f.md <<EOF\ndoc\nEOF\n%s x' "$FP")")"
expect 0 "state commit (clean)"  pre_bash_guard.sh "$(bash_json "git add state/ && git commit -m x")"
git init -q "$TMP/r"; git -C "$TMP/r" config user.email t@t; git -C "$TMP/r" config user.name t
printf 'aws_secret_access_key = "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"\n' > "$TMP/r/c.py"; git -C "$TMP/r" add c.py  # pragma: allowlist secret (AWS documentation example key, test fixture)
expect 2 "staged secret"         pre_bash_guard.sh "$(bash_json "git commit -m x")" "$TMP/r"
echo 'x=1' > "$TMP/r/c.py"; git -C "$TMP/r" add c.py
expect 0 "staged clean"          pre_bash_guard.sh "$(bash_json "git commit -m x")" "$TMP/r"

# --- post_edit_quality ---
printf 'import os\nx=1\n' > "$TMP/bad.py"; echo '{bad' > "$TMP/bad.json"; echo '{"a":1}' > "$TMP/ok.json"
printf 'API_TOKEN=abcd1234efgh5678ijkl\n' > "$TMP/t.env"
expect 2 "unused import"  post_edit_quality.sh "$(file_json "$TMP/bad.py")"
expect 2 "invalid json"   post_edit_quality.sh "$(file_json "$TMP/bad.json")"
expect 0 "valid json"     post_edit_quality.sh "$(file_json "$TMP/ok.json")"
expect 2 ".env secret"    post_edit_quality.sh "$(file_json "$TMP/t.env")"
expect 0 "events.jsonl"   post_edit_quality.sh "$(file_json "$PWD/state/events.jsonl")"
expect 0 "media skipped"  post_edit_quality.sh "$(file_json "$PWD/media/stories/D01.jpg")"

echo "SUMMARY $pass / $((pass+fail))"
[ "$fail" -eq 0 ]
