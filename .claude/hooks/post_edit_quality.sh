#!/usr/bin/env bash
# CLD01 PostToolUse hook (Edit|Write|MultiEdit). REPORT-ONLY: never rewrites files.
# Runs the cheapest relevant check for the edited file; missing tools are skipped.
# Exit 2 = feed findings back to Claude; exit 0 = clean or nothing to check.
set -u
f=$(jq -r '.tool_input.file_path // empty' 2>/dev/null) || exit 0
[ -n "$f" ] && [ -f "$f" ] || exit 0
case "$f" in */media/*|*/.git/*|*/node_modules/*) exit 0;; esac
has(){ command -v "$1" >/dev/null 2>&1; }
out=""
add(){ [ -n "$1" ] && out+="$1"$'\n'; }
case "$f" in
  *.py)
    has ruff && add "$(ruff check --quiet --select E9,F63,F7,F82,F401,F811,F841 "$f" 2>&1)"
    has ruff && { ruff format --check --quiet "$f" >/dev/null 2>&1 || add "format: $f differs from ruff format (not auto-applied)"; } ;;
  *.json)   add "$(python3 -c 'import json,sys;json.load(open(sys.argv[1]))' "$f" 2>&1 | tail -1)" ;;
  *.jsonl)  add "$(python3 -c 'import json,sys
for i,l in enumerate(open(sys.argv[1]),1):
  l=l.strip()
  if l: json.loads(l)' "$f" 2>&1 | tail -1)" ;;
  *.sh|*.bash) has shellcheck && add "$(shellcheck -S warning -f gcc "$f" 2>&1)" ;;
  *.ts|*.tsx|*.js|*.jsx|*.mjs|*.css|*.scss|*.html|*.yml|*.yaml)
    has prettier && { prettier --check --log-level warn "$f" >/dev/null 2>&1 || add "format: prettier --check fails for $f (not auto-applied)"; } ;;
esac
case "$f" in *.env|*.env.*)
  add "$(grep -nEi '(token|secret|password|api[_-]?key)[[:space:]]*=[[:space:]]*[^[:space:]]{12,}' "$f" | grep -viE 'PLACEHOLDER|PROXY_INJECTED|example' | sed 's/=.*/=<redacted>/' | sed "s|^|possible secret in $f line |")" ;;
esac
out=$(printf '%s' "$out" | sed '/^$/d')
[ -z "$out" ] && exit 0
printf 'CLD01 quality check for %s:\n%s\n' "$f" "$out" | head -40 >&2
exit 2
