# CLD01 Rollback

All changes are additive. No campaign files (`publisher/`, `state/`, `media/`, `HANDOFF.md`, `README.md`) were modified. Only `.gitignore` gained two lines.

## Full rollback (repository)
```bash
git revert <CLD01 commit sha>
```
```bash
git push -u origin claude/hopeful-wozniak-07k3sj
```
`git revert` keeps history; no force-push is needed.

## Partial rollback
| Undo | How |
|---|---|
| All hooks, temporarily | `{"disableAllHooks": true}` in `.claude/settings.local.json` |
| Hooks, permanently | delete the `"hooks"` block in `.claude/settings.json` |
| One plugin | `claude plugin disable <name>@claude-plugins-official --scope project` |
| Uninstall a plugin | `claude plugin uninstall <name>@claude-plugins-official --scope project` |
| Marketplace | `claude plugin marketplace remove claude-plugins-official` |
| Playwright MCP | delete `.mcp.json` |
| Skills / agents | delete `.claude/skills/cld-*` and `.claude/agents/` |
| CLI tools | `pip uninstall -y detect-secrets shellcheck-py pre-commit bandit pip-audit`, `npm rm -g typescript-language-server typescript` |
| Memory notes | ask Claude to forget the CLD01 notes |

## Backups
- Before any change, the user-level `~/.claude/settings.json` and `~/.claude.json` were copied to the session scratchpad (ephemeral container).
- The project had no `.claude/`, `CLAUDE.md` or `AGENTS.md` before CLD01, so `git revert` restores the exact previous state.
