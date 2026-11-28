#!/bin/bash
# E2E: verify "Made By Sandesh" tag in the app sidebar after real login.
cd /home/z/my-project

if ! curl -s -o /dev/null http://localhost:3000; then
  setsid nohup bun run dev > /tmp/dev-server.log 2>&1 &
  for i in $(seq 1 90); do curl -s -o /dev/null http://localhost:3000 && break; sleep 1; done
fi

echo "[1] opening app (fresh)"
agent-browser open http://localhost:3000 >/dev/null 2>&1
sleep 3

STATUS=$(agent-browser snapshot 2>/dev/null | grep -c "Sign in to ApexJEE")
if [ "$STATUS" -gt 0 ]; then
  echo "[2] on auth screen — logging in"
  agent-browser find label "Username" fill "demo" >/dev/null 2>&1
  agent-browser find label "Password" fill "demo1234" >/dev/null 2>&1
  agent-browser find role button click --name "Sign in" >/dev/null 2>&1
  sleep 5
else
  echo "[2] already signed in"
fi

echo "[3] checking for Sandesh tag in app snapshot"
FOUND=$(agent-browser snapshot 2>/dev/null | grep -c "Sandesh")
echo "    'Sandesh' occurrences in snapshot: $FOUND"

echo "[4] screenshot dashboard (expanded sidebar)"
agent-browser screenshot /tmp/render/app-tag-logged-in.png >/dev/null 2>&1 && echo "    saved"

echo "[5] collapse sidebar and screenshot compact badge"
agent-browser find text "Collapse" click >/dev/null 2>&1
sleep 1.5
agent-browser snapshot 2>/dev/null | grep -i "Made By Sandesh" | head -2
agent-browser screenshot /tmp/render/app-tag-collapsed.png >/dev/null 2>&1 && echo "    saved"

echo "[6] sanity: sheets tab still works (DB-backed)"
agent-browser open "http://localhost:3000/#sheets" >/dev/null 2>&1
sleep 3
agent-browser snapshot 2>/dev/null | grep -ciE "Thermodynamics|Kinematics|Formula" | head -1
echo "[done]"
