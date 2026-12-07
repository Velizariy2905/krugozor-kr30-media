#!/usr/bin/env bash
# Launch Playwright MCP. In Claude cloud containers (root, preinstalled Chromium)
# the sandbox must be disabled and the preinstalled browser used; elsewhere defaults apply.
args=(--headless --isolated --output-dir "${TMPDIR:-/tmp}/playwright-mcp")
if [ -x /opt/pw-browsers/chromium ] || [ -d /opt/pw-browsers ]; then
  args+=(--no-sandbox --executable-path /opt/pw-browsers/chromium)
fi
exec npx -y @playwright/mcp@0.0.86 "${args[@]}"
