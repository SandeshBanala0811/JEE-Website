#!/bin/bash
# Restore .env from git history, restart dev server, verify DB + demo creds.
set -u
cd /home/z/my-project

# 1. restore .env (values stay on disk, never printed)
git show 43392d67925d16b934228a34e596b6ce21fc4076:.env > .env 2>/dev/null
names=$(rg -o "^[A-Z_]+" .env | tr '\n' ' ')
echo "[env] restored variable names: $names"

# 2. stop the broken server, start a fresh one with restored env
pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null; sleep 2
setsid nohup bun run dev > /tmp/next-dev.log 2>&1 < /dev/null & disown
for i in $(seq 1 60); do
  sleep 2
  code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 http://localhost:3000/ 2>/dev/null)
  [ "$code" != "000" ] && break
done
echo "[boot] server HTTP $code"

# 3. DB health probe: register with existing username -> expect 400 (taken), not 500
code=$(curl -s -o /tmp/reg2.json -w "%{http_code}" --max-time 20 -X POST http://localhost:3000/api/auth/register -H "Content-Type: application/json" -d '{"name":"Probe","username":"demo","password":"probe12345"}')
echo "[db-probe] HTTP $code body: $(cat /tmp/reg2.json | head -c 120)"

# 4. demo credentials check (server-side hash verify)
set -a && source .env && set +a
npx tsx scripts/check-demo-creds.ts 2>&1 | tail -3
