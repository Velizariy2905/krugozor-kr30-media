# AGENTS.md

Agent instructions for this repository are in `CLAUDE.md` (authoritative) and `HANDOFF.md` (campaign runbook).

Core agent team (Claude Code subagents, `.claude/agents/`):

| Agent | Responsibility | Skills |
|---|---|---|
| architect | Architecture, planning, research, product, Hermes interop | cld-arch, cld-research, cld-product, cld-hermes |
| engineer | Implementation, APIs, data, DevOps, automation, debugging | cld-front, cld-back, cld-api, cld-data, cld-devops, cld-automation, cld-debug, cld-pcsys |
| designer | UI/UX, mobile, visual assets | cld-design, cld-mobile, cld-image |
| auditor | Testing, QA, security, perf, a11y, SEO, review | cld-audit, cld-security, cld-qa, cld-test, cld-perf, cld-access, cld-seo, cld-review |
| manager | Coordination, git, docs, memory, business, money, recovery | cld-master, cld-git, cld-document, cld-memory, cld-business, cld-money, cld-recovery |

Non-Claude agents (e.g. Hermes Agent) must treat this file plus CLAUDE.md as the contract. The production rules in CLAUDE.md apply to every agent.
