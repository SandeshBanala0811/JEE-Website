#!/bin/bash
# Thoroughly stop ALL dev-server processes, restart with restored .env, verify login.
cd /home/z/my-project

echo "[1] killing all dev server processes"
# Kill the whole tree: bun run dev parents, next dev, next-server workers, port holder
for pat in "bun run dev" "next dev" "next-server" "bash -c next" "postcss"; do
  pkill -f "$pat" 2>/dev/null
done
sleep 1
PORTPID=$(lsof -t -i:3000 2>/dev/null)
if [ -n "$PORTPID" ]; then
  echo "    port still held by: $PORTPID — killing again"
  kill -9 $PORTPID 2>/dev/null
  sleep 1
fi
REMAINING=$(lsof -t -i:3000 2>/dev/null)
if [ -z "$REMAINING" ]; then echo "    port 3000 free"; else echo "    !! port STILL held: $REMAINING"; fi

echo "[2] starting fresh dev server (loads restored .env with supabase vars)"
setsid nohup bun run dev > /tmp/dev-server.log 2>&1 &
for i in $(seq 1 90); do
  code=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000 2>/dev/null)
  if [ "$code" = "200" ] || [ "$code" = "307" ]; then echo "    up after ${i}s (HTTP $code)"; break; fi
  sleep 1
done

echo "[3] verifying credentials login"
JAR=/tmp/auth-cookies3.txt; rm -f $JAR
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
NAME=$(curl -s -b $JAR http://localhost:3000/api/auth/session | python3 -c "import sys,json;d=json.load(sys.stdin);print(d.get('user',{}).get('name','NONE'))" 2>/dev/null)
echo "    session user name: $NAME"

if [ "$NAME" != "NONE" ] && [ -n "$NAME" ]; then echo "RESULT: LOGIN OK"; else echo "RESULT: LOGIN STILL FAILING"; strings /tmp/dev-server.log | grep -iE "error|env var" | head -5; fi

echo "[4] EADDRINUSE in log? (should be none)"
strings /tmp/dev-server.log | grep -c "EADDRINUSE"
echo "[done]"
