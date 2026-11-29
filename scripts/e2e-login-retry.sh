#!/bin/bash
# Careful login retry with explicit refs, then verify sidebar badge expanded+collapsed.
set -u
cd /home/z/my-project
code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 http://localhost:3000/ 2>/dev/null)
if [ "$code" = "000" ]; then
  setsid nohup bun run dev > /tmp/next-dev.log 2>&1 < /dev/null & disown
  for i in $(seq 1 60); do sleep 2; code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 http://localhost:3000/ 2>/dev/null); [ "$code" != "000" ] && break; done
fi
echo "[boot] server HTTP $code"

agent-browser reload >/dev/null 2>&1
agent-browser wait --load networkidle >/dev/null 2>&1
sleep 1
agent-browser snapshot -i 2>/dev/null | rg -i 'textbox|button "Sign in"|ref=' | head -12
