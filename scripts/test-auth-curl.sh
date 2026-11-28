#!/bin/bash
# Test NextAuth credentials login via API (no browser, no DB access needed)
cd /home/z/my-project
if ! curl -s -o /dev/null http://localhost:3000; then
  setsid nohup bun run dev > /tmp/dev-server.log 2>&1 &
  for i in $(seq 1 60); do
    curl -s -o /dev/null http://localhost:3000 && break; sleep 1
  done
fi

JAR=/tmp/auth-cookies.txt
rm -f $JAR

# 1. Get CSRF token + session cookie
CSRF_JSON=$(curl -s -c $JAR http://localhost:3000/api/auth/csrf)
CSRF=$(echo "$CSRF_JSON" | python3 -c "import sys,json;print(json.load(sys.stdin)['csrfToken'])")
echo "[1] csrf token obtained: ${CSRF:0:12}..."

# 2. Submit credentials
CODE=$(curl -s -b $JAR -c $JAR -o /dev/null -w "%{http_code}" \
  -X POST http://localhost:3000/api/auth/callback/credentials \
  -H "Content-Type: application/x-www-form-urlencoded" \
  --data-urlencode "csrfToken=$CSRF" \
  --data-urlencode "username=demo" \
  --data-urlencode "password=demo1234" \
  --data-urlencode "callbackUrl=http://localhost:3000/" \
  --data-urlencode "json=true")
echo "[2] credentials callback HTTP: $CODE"

# 3. Check session
SESSION=$(curl -s -b $JAR http://localhost:3000/api/auth/session)
echo "[3] session: $(echo $SESSION | head -c 200)"

if [ "$CODE" = "302" ] || [ "$CODE" = "200" ] && echo "$SESSION" | grep -q '"user"'; then
  echo "RESULT: LOGIN OK"
else
  echo "RESULT: LOGIN FAILED"
fi
