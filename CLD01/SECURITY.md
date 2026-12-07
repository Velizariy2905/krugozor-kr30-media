# CLD01 Security review (2026-12-07)

## Supply-chain review
| Component | Publisher | Review |
|---|---|---|
| 16 plugins | `anthropics/claude-plugins-official` (Anthropic-curated marketplace) | Hook and MCP manifests inspected before enabling. `security-guidance` (stop-hook LLM review = token spend, plus a 180 s SessionStart install) and `hookify` (no-op without rules) left disabled. |
| @playwright/mcp | Microsoft (npm) | Pinned to `0.0.86` (the plugin uses `@latest`). Runs `--isolated --headless`. `--no-sandbox` only inside the cloud container (root + preinstalled Chromium). |
| detect-secrets, bandit, pip-audit, pre-commit, shellcheck-py | PyPI (Yelp, PyCQA, PyPA, pre-commit, shellcheck-py) | Widely used, actively maintained wheels. |
| typescript, typescript-language-server | npm | Required by `typescript-lsp`. |
| gitleaks | GitHub releases | Not installed: the proxy refused the download (403). detect-secrets used instead. |

## Repository scan
- **detect-secrets** (media excluded; hex/base64 entropy plugins disabled because manifests hold SHA-256 media hashes): **0 findings**. With entropy enabled: 135 hits, all SHA-256 hashes in `publisher/manifest_kr31.json` / `manifest_kr32.json` (verified false positives).
- **bandit** on `publisher/`: 0 high, 1 medium, 2 low.
  - B310 `publisher/kr_publisher.py:85` `urlopen`: the URL is `API + path`, with `API` from `kr_config.env` (https Graph API base). **Accepted**: no user-controlled scheme.
  - B101 `assert` usage (low).
- **ruff** errors-only ruleset: clean. Full ruleset: 43 style findings in the production publisher. **Deliberately not changed**: live campaign code is not refactored without owner approval.
- **Token handling:** the publisher sends `Authorization: Bearer PROXY_INJECTED`, and the agent proxy injects the real token for `graph.facebook.com`. No token in the repository.

## Controls added
- **PreToolUse guard** (`.claude/hooks/pre_bash_guard.sh`): blocks force-push and history rewrites, recursive deletion of `state/ media/ publisher/ .git`, and secrets in files being committed. Heredoc bodies are ignored, to avoid false positives on documentation text.
- **PostToolUse check**: flags secrets written to `.env` files (values redacted).
- `permissions.deny`: reading `*.pem`, `id_rsa*`, `.env.local`; force-push.
- `.gitignore`: `.claude/settings.local.json`, `.playwright-mcp/`.
- `enableAllProjectMcpServers: false`: Claude Code asks the owner before the first use of a project MCP server.
- No existing protection was disabled. The environment's own stop hook is untouched.

## Residual risks
- The hooks are heuristic (regex plus detect-secrets) and are not a substitute for review. They **fail open** when tools are missing, by design, so scheduled publishing commits are never blocked by a missing dependency.
- Plugins can update from the marketplace: re-inspect hooks after updates (`claude plugin details <name>`).
- Tools installed in this container vanish when it is recycled until `bootstrap.sh` becomes the setup script (see APPROVALS.md).
