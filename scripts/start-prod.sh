#!/bin/bash
# Production server for the sandbox: stop dev processes, sync standalone
# assets, source .env, start the standalone Next server on :3000, verify.
cd /home/z/my-project

echo "[1] stopping any running server (dev or prod)"
for pat in "next dev" "next-server" "standalone/server.js" "bash -c next" "postcss"; do
  pkill -f "$pat" 2>/dev/null
done
sleep 1
PORTPID=$(lsof -t -i:3000 2>/dev/null)
if [ -n "$PORTPID" ]; then kill -9 $PORTPID 2>/dev/null; sleep 1; fi

if [ ! -f .next/standalone/server.js ]; then
  echo "!! .next/standalone/server.js missing — run 'bun run build' first"
  exit 1
fi

echo "[2] syncing static assets into standalone output"
mkdir -p .next/standalone/.next
rm -rf .next/standalone/public .next/standalone/.next/static
cp -r public .next/standalone/public
cp -r .next/static .next/standalone/.next/static

echo "[3] starting production server"
set -a; . ./.env; set +a
export NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
setsid nohup node .next/standalone/server.js > /tmp/prod-server.log 2>&1 &

for i in $(seq 1 60); do
  code=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000 2>/dev/null)
  if [ "$code" = "200" ] || [ "$code" = "307" ]; then echo "    up after ${i}s (HTTP $code)"; break; fi
  sleep 1
done

echo "[4] verifying credentials login (demo)"
JAR=/tmp/auth-cookies-prod.txt; rm -f $JAR
CSRF=$(curl -s -c $JAR http://localhost:3000/api/auth/csrf | python3 -c "import sys,json;print(json.load(sys.stdin)['csrfToken'])")
CODE=$(curl -s -b $JAR -c $JAR -o /dev/null -w "%{http_code}" \
  -X POST http://localhost:3000/api/auth/callback/credentials \
  -H "Content-Type: application/x-www-form-urlencoded" \
  --data-urlencode "csrfToken=$CSRF" \
  --data-urlencode "username=demo" \
  --data-urlencode "password=demo1234" \
  --data-urlencode "callbackUrl=http://localhost:3000/" \
  --data-urlencode "json=true")
NAME=$(curl -s -b $JAR http://localhost:3000/api/auth/session | python3 -c "import sys,json;d=json.load(sys.stdin);print(d.get('user',{}).get('name','NONE'))" 2>/dev/null)
echo "    session user: $NAME"
if [ "$NAME" != "NONE" ] && [ -n "$NAME" ]; then echo "RESULT: PROD UP + LOGIN OK"; else echo "RESULT: LOGIN FAILED"; tail -20 /tmp/prod-server.log; fi
