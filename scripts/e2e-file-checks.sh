#!/bin/bash
# Verify /api/sheets/<id>/file returns 200 for the 3 moved PDFs + electronic effects note.
set -u
cd /home/z/my-project
code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 http://localhost:3000/ 2>/dev/null)
if [ "$code" = "000" ]; then
  setsid nohup bun run dev > /tmp/next-dev.log 2>&1 < /dev/null & disown
  for i in $(seq 1 60); do sleep 2; code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 http://localhost:3000/ 2>/dev/null); [ "$code" != "000" ] && break; done
fi
echo "[boot] server HTTP $code"

agent-browser open "http://localhost:3000/#sheets" >/dev/null 2>&1
agent-browser wait --load networkidle >/dev/null 2>&1
sleep 1
# re-login if needed
if ! agent-browser snapshot -i 2>/dev/null | rg -qi 'dashboard|FORMULA SHEETS'; then
  agent-browser find label "Username" fill "demo" >/dev/null 2>&1
  agent-browser find label "Password" fill "demo1234" >/dev/null 2>&1
  agent-browser find role button click --name "Sign in" >/dev/null 2>&1 || agent-browser find text "Sign In" click >/dev/null 2>&1
  agent-browser wait --load networkidle >/dev/null 2>&1
  sleep 2
fi

check() {
  local id="$1" label="$2"
  local st=$(agent-browser eval "fetch('/api/sheets/$id/file').then(r=>r.status+' ct='+r.headers.get('content-type')+' bytes='+(r.status===200?0:0)).catch(e=>'ERR')" 2>/dev/null | tr -d '"')
  # fetch content-length via second call
  local len=$(agent-browser eval "fetch('/api/sheets/$id/file').then(async r=>{const b=await r.arrayBuffer();return r.status+' '+b.byteLength})" 2>/dev/null | tr -d '"')
  echo "$label -> $st | full=$len"
}
check cmwz4curd0003mfpd0okzxury "Thermodynamics (moved to Sheets)"
check cmwz4cra80000mfpddbx9fr5u  "Periodic Table (moved to Sheets)"
check cmwz4csq70001mfpd1tar2kjo  "Chemical Bonding (moved to Sheets)"
check cmwz4cttq0002mfpd2i8oknlu  "Electronic Effects (kept in Short Notes)"

echo "[e2e] sheets tab screenshot"
agent-browser screenshot /tmp/sheets-tab.png >/dev/null 2>&1 && echo saved /tmp/sheets-tab.png
