#!/bin/bash
# E2E: "Made By Sandesh" tag visible on login screen + in app sidebar (expanded & collapsed).
set -u
cd /home/z/my-project
code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 http://localhost:3000/ 2>/dev/null)
if [ "$code" = "000" ]; then
  setsid nohup bun run dev > /tmp/next-dev.log 2>&1 < /dev/null & disown
  for i in $(seq 1 60); do sleep 2; code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 http://localhost:3000/ 2>/dev/null); [ "$code" != "000" ] && break; done
fi
echo "[boot] server HTTP $code"

echo "[1] logged-out login screen"
agent-browser cookies clear >/dev/null 2>&1
agent-browser open http://localhost:3000/ >/dev/null 2>&1
agent-browser wait --load networkidle >/dev/null 2>&1
sleep 1
hits=$(agent-browser snapshot 2>/dev/null | rg -c 'Made By|Sandesh' || true)
echo "login screen 'Made By/Sandesh' matches: $hits"
agent-browser screenshot /tmp/madeby-login.png >/dev/null 2>&1 && echo saved /tmp/madeby-login.png

echo "[2] login as demo -> sidebar expanded"
agent-browser find label "Username" fill "demo" >/dev/null 2>&1
agent-browser find label "Password" fill "demo1234" >/dev/null 2>&1
agent-browser find role button click --name "Sign in" >/dev/null 2>&1 || agent-browser find text "Sign In" click >/dev/null 2>&1
agent-browser wait --load networkidle >/dev/null 2>&1
sleep 2
hits=$(agent-browser snapshot 2>/dev/null | rg -c 'Made By|Sandesh' || true)
echo "sidebar (expanded) 'Made By/Sandesh' matches: $hits"
agent-browser screenshot /tmp/madeby-sidebar.png >/dev/null 2>&1 && echo saved /tmp/madeby-sidebar.png

echo "[3] collapse sidebar"
agent-browser find role button click --name "Collapse sidebar" >/dev/null 2>&1 || agent-browser find text "Collapse" click >/dev/null 2>&1
sleep 1
hits=$(agent-browser snapshot 2>/dev/null | rg -c 'Sandesh' || true)
has_s=$(agent-browser get count '[aria-label="Made By Sandesh"]' 2>/dev/null)
echo "sidebar (collapsed) tooltip-text matches: $hits | aria-label badge count: $has_s"
agent-browser screenshot /tmp/madeby-collapsed.png >/dev/null 2>&1 && echo saved /tmp/madeby-collapsed.png
