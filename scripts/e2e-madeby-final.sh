#!/bin/bash
# Final e2e: login as demo, verify sidebar "Made By Sandesh" badge expanded + collapsed.
set -u
cd /home/z/my-project
code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 http://localhost:3000/ 2>/dev/null)
if [ "$code" = "000" ]; then
  setsid nohup bun run dev > /tmp/next-dev.log 2>&1 < /dev/null & disown
  for i in $(seq 1 60); do sleep 2; code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 http://localhost:3000/ 2>/dev/null); [ "$code" != "000" ] && break; done
fi
echo "[boot] server HTTP $code"

agent-browser open http://localhost:3000/ >/dev/null 2>&1
agent-browser wait --load networkidle >/dev/null 2>&1
sleep 1
snap=$(agent-browser snapshot -i 2>/dev/null)
echo "$snap" | rg -o 'textbox "Username"[^]]*ref=[^]]+' | head -1

agent-browser find label "Username" fill "demo" >/dev/null 2>&1
agent-browser find label "Password" fill "demo1234" >/dev/null 2>&1
agent-browser find role button click --name "Sign in" >/dev/null 2>&1
agent-browser wait --load networkidle >/dev/null 2>&1
sleep 2

dash=$(agent-browser snapshot 2>/dev/null | rg -c 'Dashboard|FORMULA SHEETS|Formula Hub' || true)
toast=$(agent-browser snapshot 2>/dev/null | rg -c 'Invalid username' || true)
echo "[login] dashboard markers: $dash | invalid toast: $toast"

expanded=$(agent-browser snapshot 2>/dev/null | rg -c 'Made By|Sandesh' || true)
echo "[sidebar expanded] 'Made By/Sandesh' matches: $expanded"
agent-browser screenshot /tmp/madeby-final-expanded.png >/dev/null 2>&1 && echo saved /tmp/madeby-final-expanded.png

agent-browser find role button click --name "Collapse sidebar" >/dev/null 2>&1
sleep 1
collapsed=$(agent-browser get count '[aria-label="Made By Sandesh"]' 2>/dev/null)
echo "[sidebar collapsed] badge count: $collapsed"
agent-browser screenshot /tmp/madeby-final-collapsed.png >/dev/null 2>&1 && echo saved /tmp/madeby-final-collapsed.png
