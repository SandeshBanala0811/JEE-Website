#!/bin/bash
# Fill by refs, login, verify sidebar badge (expanded + collapsed).
set -u
cd /home/z/my-project
code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 http://localhost:3000/ 2>/dev/null)
if [ "$code" = "000" ]; then
  setsid nohup bun run dev > /tmp/next-dev.log 2>&1 < /dev/null & disown
  for i in $(seq 1 60); do sleep 2; code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 http://localhost:3000/ 2>/dev/null); [ "$code" != "000" ] && break; done
fi
echo "[boot] server HTTP $code"

agent-browser fill @e24 "demo" >/dev/null 2>&1
agent-browser fill @e25 "demo1234" >/dev/null 2>&1
agent-browser click @e26 >/dev/null 2>&1
agent-browser wait --load networkidle >/dev/null 2>&1
sleep 2

url=$(agent-browser get url 2>/dev/null)
echo "url now: $url"
hits=$(agent-browser snapshot 2>/dev/null | rg -c 'Made By|Sandesh' || true)
echo "sidebar (expanded) 'Made By/Sandesh' matches: $hits"
agent-browser screenshot /tmp/madeby-sidebar2.png >/dev/null 2>&1 && echo saved /tmp/madeby-sidebar2.png

agent-browser find role button click --name "Collapse sidebar" >/dev/null 2>&1
sleep 1
has_s=$(agent-browser get count '[aria-label="Made By Sandesh"]' 2>/dev/null)
echo "collapsed: aria-label 'Made By Sandesh' count: $has_s"
agent-browser screenshot /tmp/madeby-collapsed2.png >/dev/null 2>&1 && echo saved /tmp/madeby-collapsed2.png
