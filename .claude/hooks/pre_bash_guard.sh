#!/usr/bin/env bash
# CLD01 PreToolUse hook (Bash). Blocks only clearly unsafe git operations and
# secrets entering a commit. Fails OPEN if tools are missing, so the KR30
# scheduled publisher commits are never blocked by an absent dependency.
set -u
cmd=$(jq -r '.tool_input.command // empty' 2>/dev/null) || exit 0
[ -n "$cmd" ] || exit 0
# Ignore heredoc bodies (documentation text written to files is not executed).
cmd=$(awk '
  inh { if ($0 == tag || $0 ~ "^[[:space:]]*" tag "$") inh=0; next }
  { print }
  match($0, /<<-?[[:space:]]*["'"'"']?[A-Za-z_][A-Za-z0-9_]*/) {
    t=substr($0, RSTART, RLENGTH); gsub(/^<<-?[[:space:]]*["'"'"']?/, "", t); tag=t; inh=1 }
' <<<"$cmd")
deny(){ echo "CLD01 guard: $1" >&2; exit 2; }
# 1. Force-push / history rewrite on shared branches.
if grep -qE 'git[[:space:]]+push[^|;&]*(--force([^-]|$)|[[:space:]]-f([[:space:]]|$))' <<<"$cmd"; then
  deny "force-push is blocked. Use --force-with-lease only with owner approval (see CLD01/APPROVALS.md)."
fi
grep -qE 'git[[:space:]]+(filter-branch|filter-repo)' <<<"$cmd" && deny "history rewrite requires owner approval."
# 2. Destructive removal of campaign data.
grep -qE '(^|[;&|[:space:]])rm[[:space:]]+-[a-zA-Z]*[rR][a-zA-Z]*([[:space:]]+[^|;&]*)?[[:space:]](\./)?(state|media|publisher|\.git)(/|[[:space:]]|$)' <<<"$cmd" \
  && deny "recursive delete of state/, media/, publisher/ or .git is blocked (production campaign data)."
# 3. Secret scan on commit (staged files only, media excluded; SHA-256 hashes are not secrets).
if grep -qE 'git[[:space:]]+commit' <<<"$cmd" && command -v detect-secrets >/dev/null 2>&1; then
  root=$(git rev-parse --show-toplevel 2>/dev/null) || exit 0
  mapfile -t files < <(cd "$root" && git diff --cached --name-only --diff-filter=ACM | grep -vE '^media/|\.(jpg|jpeg|png|mp4|gif|webp|pdf)$')
  # 'git commit -a' / 'git add ... && git commit': also scan tracked modified files.
  grep -qE '(git[[:space:]]+add|commit[^|;&]*[[:space:]]-[a-zA-Z]*a)' <<<"$cmd" && mapfile -t -O "${#files[@]}" files < <(cd "$root" && git diff --name-only --diff-filter=ACM | grep -vE '^media/')
  [ "${#files[@]}" -eq 0 ] && exit 0
  res=$(cd "$root" && timeout 20 detect-secrets scan --disable-plugin HexHighEntropyString --disable-plugin Base64HighEntropyString "${files[@]}" 2>/dev/null \
        | python3 -c 'import json,sys
d=json.load(sys.stdin)["results"]
print("\n".join(f"{f}:{x['"'"'line_number'"'"']} {x['"'"'type'"'"']}" for f,v in d.items() for x in v))' 2>/dev/null)
  [ -n "$res" ] && deny "possible secret in files to be committed (values not shown):
$res
Remove it or, if a false positive, add an inline '# pragma: allowlist secret' comment."
fi
exit 0
