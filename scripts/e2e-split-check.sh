#!/bin/bash
# Single-call e2e: ensure dev server is up, login as demo, verify Sheets & Short Notes split.
set -u
cd /home/z/my-project

code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 http://localhost:3000/ 2>/dev/null)
if [ "$code" = "000" ]; then
  echo "[boot] starting dev server..."
  setsid nohup bun run dev > /tmp/next-dev.log 2>&1 < /dev/null &
  disown
  for i in $(seq 1 60); do
    sleep 2
    code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 http://localhost:3000/ 2>/dev/null)
    [ "$code" != "000" ] && break
  done
fi
echo "[boot] server HTTP $code"

echo "[e2e] open app"
agent-browser open http://localhost:3000/ >/dev/null 2>&1
agent-browser wait --load networkidle >/dev/null 2>&1
sleep 1

# Login if we are not already in the app (look for the dashboard/nav)
if agent-browser snapshot -i 2>/dev/null | rg -qi 'dashboard'; then
  echo "[e2e] already logged in"
else
  echo "[e2e] logging in as demo"
  agent-browser find label "Username" fill "demo" >/dev/null 2>&1 || agent-browser snapshot -i | head -20
  agent-browser find label "Password" fill "demo1234" >/dev/null 2>&1
  agent-browser find role button click --name "Sign in" >/dev/null 2>&1 || agent-browser find text "Sign In" click >/dev/null 2>&1
  agent-browser wait --load networkidle >/dev/null 2>&1
  sleep 2
fi

echo "[e2e] navigate to #sheets"
agent-browser open "http://localhost:3000/#sheets" >/dev/null 2>&1
agent-browser wait --load networkidle >/dev/null 2>&1
sleep 2
echo "--- SHEETS TAB: stat + short-notes titles present? ---"
agent-browser snapshot 2>/dev/null | rg -i 'formula sheets|short notes|thermodynamics|periodic table|chemical bonding|electronic effects|motivation' | head -25

echo "[e2e] navigate to #notes"
agent-browser open "http://localhost:3000/#notes" >/dev/null 2>&1
agent-browser wait --load networkidle >/dev/null 2>&1
sleep 2
echo "--- SHORT NOTES TAB: what is listed? ---"
agent-browser snapshot 2>/dev/null | rg -i 'short notes|thermodynamics|periodic table|chemical bonding|electronic effects|motivation|PDF notes|written notes' | head -25

echo "[e2e] screenshot tabs"
agent-browser screenshot /tmp/notes-tab.png >/dev/null 2>&1 && echo saved /tmp/notes-tab.png
