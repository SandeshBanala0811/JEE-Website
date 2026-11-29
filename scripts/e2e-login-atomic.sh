#!/bin/bash
# Fully atomic login: fresh snapshot -> parse refs -> fill -> click -> check result.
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
u_ref=$(echo "$snap" | rg -o 'textbox "Username".*?\[(ref=[^]]+)\]' -or '$1' | head -1)
p_ref=$(echo "$snap" | rg -o 'textbox "Password".*?\[(ref=[^]]+)\]' -or '$1' | head -1)
b_ref=$(echo "$snap" | rg -o 'button "Sign in".*?\[(ref=[^]]+)\]' -or '$1' | head -1)
echo "refs: user=$u_ref pass=$p_ref btn=$b_ref"
[ -z "$u_ref" ] && { echo "ERROR: already logged in?"; agent-browser get url; exit 0; }

agent-browser fill "$u_ref" "demo"
agent-browser fill "$p_ref" "demo1234"
agent-browser click "$b_ref"
agent-browser wait --load networkidle >/dev/null 2>&1
sleep 2

echo "url: $(agent-browser get url 2>/dev/null)"
dash=$(agent-browser snapshot 2>/dev/null | rg -c 'Dashboard|FORMULA SHEETS|JEE Command Centre' || true)
toast=$(agent-browser snapshot 2>/dev/null | rg -c 'Invalid username' || true)
echo "dashboard markers: $dash | invalid-cred toast: $toast"
agent-browser screenshot /tmp/madeby-final.png >/dev/null 2>&1 && echo saved /tmp/madeby-final.png
