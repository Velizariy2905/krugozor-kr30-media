# Known issues register
| ID | Date | Area | Issue | Status | Workaround |
|---|---|---|---|---|---|
| KI-001 | 2026-12-07 | MCP | context7 hosted MCP blocked by environment network policy (proxy 403 for mcp.context7.com) | Open: owner action | Plugin disabled; enable after allowlisting host |
| KI-002 | 2026-12-07 | MCP | Playwright MCP plugin default launch fails as root ("Chromium sandboxing failed") | Fixed | Project .mcp.json uses .claude/mcp/playwright.sh (--no-sandbox in cloud only) |
| KI-003 | 2026-12-07 | Tests | Mock tests fail with IndexError when run without argv[1] | By design | Pass the publisher dir: `python3 publisher/test_publisher_mock.py "$PWD/publisher"` on a copy |
| KI-004 | 2026-12-07 | Tooling | CLI tools installed via pip/npm are lost when the cloud container is recycled | Open: owner action | Add CLD01/scripts/bootstrap.sh as the environment setup script |
| KI-005 | 2026-12-07 | Tooling | gitleaks binary download from GitHub releases refused by proxy (403) | Workaround | detect-secrets (Yelp) used instead |
