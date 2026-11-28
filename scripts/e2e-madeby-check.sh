#!/bin/bash
# E2E check: "Made By Sandesh" tag visible on auth screen (logged out) and in app sidebar (logged in).
cd /home/z/my-project

# 1. Ensure dev server is running (boot may have started it already)
if ! curl -s -o /dev/null -w "%{http_code}" http://localhost:3000 | grep -q "200\|307"; then
  echo "[server] starting dev server..."
  setsid nohup bun run dev > /tmp/dev-server.log 2>&1 &
  for i in $(seq 1 60); do
    code=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000 2>/dev/null)
    if [ "$code" = "200" ] || [ "$code" = "307" ]; then echo "[server] up after ${i}s (HTTP $code)"; break; fi
    sleep 1
  done
else
  echo "[server] already running"
fi

# 2. Check tag present in served HTML/JS bundle (static sanity)
echo "[static] grep Made By Sandesh in client bundle:"
grep -rl "Made By" .next/static/chunks/ 2>/dev/null | head -3 || echo "  (checking source instead)"
grep -c "Made By" src/components/jee/sidebar.tsx src/components/jee/auth-screen.tsx

# 3. Browser: logged-out auth screen
echo "[browser] opening auth screen..."
agent-browser open http://localhost:3000 >/dev/null 2>&1
sleep 3
agent-browser snapshot 2>/dev/null | grep -i -A1 -B1 "Sandesh" || echo "  !! 'Sandesh' NOT found on auth screen"
agent-browser screenshot /tmp/render/auth-tag.png 2>/dev/null && echo "[browser] auth screenshot saved"

# 4. Log in
echo "[browser] logging in..."
agent-browser find label "Username" fill "demo" >/dev/null 2>&1
agent-browser find label "Password" fill "demo1234" >/dev/null 2>&1
agent-browser find role button click --name "Sign in" >/dev/null 2>&1
sleep 4

# 5. Check sidebar tag after login
echo "[browser] checking sidebar after login..."
agent-browser snapshot 2>/dev/null | grep -i "Sandesh" || echo "  !! 'Sandesh' NOT found in app after login"
agent-browser screenshot /tmp/render/app-tag.png 2>/dev/null && echo "[browser] app screenshot saved"

echo "[done]"
