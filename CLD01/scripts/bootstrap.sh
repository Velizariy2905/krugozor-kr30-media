#!/usr/bin/env bash
# CLD01 bootstrap: installs the CLI tools the CLD01 hooks use. Idempotent, non-interactive.
# Suitable as a Claude Code cloud environment setup script (owner adds it in environment settings).
set -euo pipefail
pip install -q --disable-pip-version-check detect-secrets shellcheck-py pre-commit bandit pip-audit
command -v typescript-language-server >/dev/null 2>&1 || npm i -g --silent typescript typescript-language-server
echo "CLD01 bootstrap complete"
