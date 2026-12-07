# CLD01: Отчет за средата на Claude Code (07.12.2026)

**Хранилище:** `velizariy2905/krugozor-kr30-media` · **Клон:** `claude/hopeful-wozniak-07k3sj`
**Среда:** облачен контейнер на Claude Code (Ubuntu 24.04, Claude Code 2.1.337, Node 22, Python 3.13, 4 vCPU / 15 GiB). Контейнерът е временен: трайно е само това, което е в git.

## Важно: защита на живата кампания
Това хранилище обслужва **живата Instagram кампания KR30/KR32**, с планирани публикации, които commit-ват в `state/`. Затова:
- **не е променен** нито един файл в `publisher/`, `state/`, `media/`, `HANDOFF.md`, `README.md`;
- куките (hooks) **само докладват** и не форматират код. Пазачът блокира само опасни операции и **пропуска**, ако липсва инструмент, за да не блокира публикуване;
- pre-commit **не е инсталиран** в `.git/hooks`;
- тестовете на publisher-а: **17/17 и 10/10 преди и след** промените.

## Начално → крайно състояние
| | Преди | След |
|---|---|---|
| CLAUDE.md / AGENTS.md | няма | ✅ създадени |
| Skills на проекта | 0 | **30** (`cld-*`, зареждат се при нужда) |
| Агенти | 0 | **5** (architect, engineer, designer, auditor, manager) |
| Hooks на проекта | 0 | **2** (+ 19/19 теста) |
| Marketplaces | 1 вграден | + `claude-plugins-official` (Anthropic) |
| Плъгини | 0 | **16 инсталирани**, 12 активни |
| MCP сървъри | 0 | Playwright (проверен) |
| CLI инструменти | ruff, pyright, prettier, eslint | + detect-secrets, bandit, pip-audit, pre-commit, shellcheck, typescript-language-server |
| Памет (Claude Code memory) | 0 бележки | 2 бележки (езикова политика, CLD01) |

## Класификация (общо 80 елемента)
| Статус | Брой | Примери |
|---|---|---|
| INSTALLED AND VERIFIED | 14 | 12 плъгина, Playwright MCP (25 инструмента + отваряне на страница), typescript-lsp |
| CONFIGURED | 37 | 30 skills, 5 агента, 2 hooks |
| ALREADY AVAILABLE | 5 | GitHub (`gh`), памет, търсене, Instagram Graph API, файлова система |
| REQUIRES AUTHENTICATION | 14 | Figma, Notion, HubSpot, Google Drive/Calendar/Gmail, Supabase, Cloudflare, Sentry… |
| REQUIRES OWNER APPROVAL | 3 | Context7 (мрежа), security-guidance (разход на токени), одобрение на Playwright MCP |
| NOT NECESSARY | 6 | PostgreSQL/SQLite/Redis (няма бази в проекта), hookify, Lighthouse CLI (за всеки уеб проект поотделно) |
| INCOMPATIBLE | 1 | Docker: няма daemon в облачния контейнер |
| FAILED → решено | 3 | Playwright като root (поправено с launcher), фалшива тревога на пазача при heredoc (поправено), gitleaks (заменен с detect-secrets) |

Подробности: `INVENTORY.json`, `PLUGINS.csv`, `SKILLS.csv`, `MCP.csv`, `AGENTS.json`, `HOOKS.json`.

## Доказателства
- `claude plugin install …` → „Successfully installed“ ×16.
- Playwright MCP: `initialize` → Playwright 1.66, `tools/list` → 25, `browser_navigate` → страницата е заредена и snapshot е върнат.
- Hooks: `bash CLD01/scripts/test_hooks.sh` → **SUMMARY 19 / 19**. Работят и в тази сесия: post-edit куката отчете формат, а пазачът блокира текст с force-push (фалшива тревога, поправена и покрита с тест).
- `pre-commit run --all-files` → 4/4 Passed.
- Сигурност: 0 тайни в хранилището; bandit 0 high, 1 medium (приет). Вижте `SECURITY.md`.
- Регресия: `test_publisher_mock` 17/17, `test_kr32_mock` 10/10.

## Ресурси
Hooks: 14 ms за обикновена команда, ~230 ms при commit, ~35 ms след редакция на Python. Контекст: ~1.1k токена за описанията на skills и агенти, ~0.5k за CLAUDE.md. Диск: 5.5 MB кеш на плъгини. Подробности: `BENCHMARK.md`.

## Какво се изисква от вас
Вижте **`APPROVALS.md`**. Накратко: (1) „Allow“ за Playwright MCP при първото стартиране; (2) setup script `bootstrap.sh` за средата; (3) разрешение за хоста `mcp.context7.com`; (4) OAuth само за услугите, които ще ползвате.

## Ограничения (честно)
- Инструментите, инсталирани в контейнера (pip/npm), изчезват при нова сесия, докато не се добави setup script. Плъгините, skills, агентите и hooks са в git и се запазват.
- Проектите METODI IVANOV, LOCAL BUSINESS BELGIUM, CHOCHI OS и HERMES AGENT нямат свои хранилища. Подготвени са шаблони за изолация, без смесване в това repo.
- Skills и агентите са проверени по формат. Claude Code ги зарежда при следващо стартиране на сесия.

Връщане назад: `ROLLBACK.md` · Следващи стъпки: `NEXT.md` · Известни проблеми: `KNOWN_ISSUES.md`
