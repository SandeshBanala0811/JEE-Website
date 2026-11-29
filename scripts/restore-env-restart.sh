#!/bin/bash
# Restore Supabase .env from git history and restart dev server, then verify login.
cd /home/z/my-project

echo "[1] restoring .env from commit e35fbe0 (supabase vars)"
git show e35fbe0:.env > .env
chmod 600 .env
echo "    var names now: $(grep -oE '^[A-Z_]+' .env | tr '\n' ' ')"

echo "[2] stopping any dev server on :3000"
PID=$(lsof -t -i:3000 2>/dev/null | head -1)
if [ -n "$PID" ]; then kill "$PID" 2>/dev/null; sleep 2; kill -9 "$PID" 2>/dev/null; fi
echo "    stopped (pid: ${PID:-none})"

echo "[3] starting dev server with restored env"
setsid nohup bun run dev > /tmp/dev-server.log 2>&1 &
for i in $(seq 1 60); do
  code=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000 2>/dev/null)
  if [ "$code" = "200" ] || [ "$code" = "307" ]; then echo "    up after ${i}s (HTTP $code)"; break; fi
  sleep 1
done

echo "[4] verifying credentials login via API"
JAR=/tmp/auth-cookies2.txt; rm -f $JAR
CSRF=$(curl -s -c $JAR http://localhost:3000/api/auth/csrf | python3 -c "import sys,json;print(json.load(sys.stdin)['csrfToken'])")
CODE=$(curl -s -b $JAR -c $JAR -o /dev/null -w "%{http_code}" \
  -X POST http://localhost:3000/api/auth/callback/credentials \
  -H "Content-Type: application/x-www-form-urlencoded" \
  --data-urlencode "csrfToken=$CSRF" \
  --data-urlencode "username=demo" \
  --data-urlencode "password=demo1234" \
  --data-urlencode "callbackUrl=http://localhost:3000/" \
  --data-urlencode "json=true")
echo "    callback HTTP: $CODE"
SESSION=$(curl -s -b $JAR http://localhost:3000/api/auth/session)
echo "    session user: $(echo "$SESSION" | python3 -c "import sys,json;d=json.load(sys.stdin);print(d.get('user',{}).get('name','NONE'))" 2>/dev/null)"

echo "[5] checking secret warnings gone"
grep -c "NO_SECRET" /tmp/dev-server.log | head -1

echo "[done]"
