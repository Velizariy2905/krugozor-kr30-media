# CLD01 Benchmark (2026-12-07 · cloud container, 4 vCPU, 15 GiB RAM)

## Regression: campaign code untouched
| Suite | Before CLD01 | After CLD01 |
|---|---|---|
| test_publisher_mock.py | 17/17 PASS (177 ms) | see REPORT.md (final run) |
| test_kr32_mock.py | 10/10 PASS (119 ms) | see REPORT.md (final run) |
| CLD01 hook suite | n/a | 19/19 PASS |
| pre-commit --all-files | n/a | 4/4 checks Passed |

## Hook latency (3 runs each)
| Hook | Case | Latency |
|---|---|---|
| pre_bash_guard | ordinary command | ~14 ms |
| pre_bash_guard | `git commit` (detect-secrets on changed files) | 223–245 ms |
| post_edit_quality | Python file (ruff check + format --check) | 31–38 ms |

## Context cost
| Item | Up front | Notes |
|---|---|---|
| 30 skill + 5 agent descriptions | ~4.3 KB (~1.1k tokens) | bodies (~47 KB) load only when used |
| CLAUDE.md | ~2 KB (~0.5k tokens) | every session |
| 12 enabled plugins | skill/command descriptions only | `claude plugin details <name>` shows projected token cost |
| Playwright MCP | 25 tool schemas, deferred | only after the owner approves the server |

## Disk and startup
- Plugin cache: 5.5 MB. Repo additions: under 200 KB (no binaries).
- Playwright MCP start (npx cached): a few seconds; first `browser_navigate` OK.
- Deliberately excluded: security-guidance SessionStart install (up to 180 s) and its per-stop LLM review.
