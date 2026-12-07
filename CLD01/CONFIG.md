# CLD01 Configuration map

| File | Purpose | Scope |
|---|---|---|
| `CLAUDE.md` | Project rules: campaign hard rules, conventions, CLD01 pointers | loaded every session |
| `AGENTS.md` | Agent team and contract for non-Claude agents (Hermes) | reference |
| `.claude/settings.json` | Marketplace, enabled plugins, permissions, hooks, MCP enablement | project (committed) |
| `.claude/settings.local.json` | Personal overrides | gitignored |
| `.claude/skills/cld-*/SKILL.md` | 30 skills: description loaded up front, body on demand | project |
| `.claude/agents/*.md` | 5 core subagents | project |
| `.claude/hooks/*.sh` | Guard and quality hooks | project |
| `.claude/mcp/playwright.sh` | Portable Playwright MCP launcher | project |
| `.mcp.json` | Project MCP servers (playwright) | project; owner approves on first run |
| `.pre-commit-config.yaml` | Opt-in offline checks (`pre-commit run --all-files`) | manual |
| `~/.claude/settings.json` | User level: `claude-plugins-official` marketplace | container (ephemeral) |
| `CLD01/scripts/gen_skills.py` | Regenerates skills and SKILLS.csv | tool |
| `CLD01/scripts/test_hooks.sh` | Hook regression tests (19 cases) | tool |
| `CLD01/scripts/bootstrap.sh` | Installs CLI tools; candidate environment setup script | tool |
| `CLD01/projects/*/CONTEXT.md` | Isolation templates for the 7 project contexts | templates |
| `CLD01/templates/` | ADR, PRD, Bulgarian owner report | templates |
| `CLD01/KNOWN_ISSUES.md` | Known issues register | knowledge |
| Claude Code memory | notes `language-split`, `cld01-environment` | account memory for this repo |

## Plugins
- **Enabled (project):** frontend-design, code-review, pr-review-toolkit, commit-commands, feature-dev, claude-md-management, claude-code-setup, code-simplifier, skill-creator, plugin-dev, pyright-lsp, typescript-lsp.
- **Installed but disabled:** playwright (replaced by `.mcp.json`), context7 (network blocked), security-guidance (token spend), hookify (no rules).

## Usage
- Skill: `/cld-audit`, `/cld-seo`, … or let Claude select one by its description.
- Agent: "use the auditor agent to review this diff".
- Regenerate skills: `python3 CLD01/scripts/gen_skills.py`.
- Test hooks: `bash CLD01/scripts/test_hooks.sh`.
- Campaign regression: copy `publisher/` and `state/` to a temp dir, then `python3 publisher/test_publisher_mock.py <copy>/publisher`.
