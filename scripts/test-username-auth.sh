#!/bin/bash
# E2E test of username-based auth (NextAuth credentials) against the running dev server.
set -u
BASE="http://localhost:3000"
JAR="/tmp/apex-jar.txt"
rm -f "$JAR"

echo "== 1) fetch CSRF token =="
CSRF_JSON=$(curl -s -c "$JAR" "$BASE/api/auth/csrf")
echo "$CSRF_JSON"
CSRF=$(echo "$CSRF_JSON" | python3 -c "import sys,json;print(json.load(sys.stdin)['csrfToken'])")

echo "== 2) login demo / demo1234 (correct) =="
curl -s -b "$JAR" -c "$JAR" -o /dev/null -w "status: %{http_code} redirect: %{redirect_url}\n" \
  -X POST "$BASE/api/auth/callback/credentials" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  --data-urlencode "csrfToken=$CSRF" \
  --data-urlencode "username=demo" \
  --data-urlencode "password=demo1234" \
  --data-urlencode "redirect=false" \
  --data-urlencode "json=true"

echo "== 3) session with cookie =="
curl -s -b "$JAR" "$BASE/api/auth/session" | python3 -m json.tool

echo "== 4) profile shows username =="
curl -s -b "$JAR" "$BASE/api/profile" | python3 -m json.tool

echo "== 5) login with WRONG password (must fail) =="
CSRF2=$(curl -s -c /tmp/apex-jar2.txt "$BASE/api/auth/csrf" | python3 -c "import sys,json;print(json.load(sys.stdin)['csrfToken'])")
curl -s -b /tmp/apex-jar2.txt -o /dev/null -w "status: %{http_code} redirect: %{redirect_url}\n" \
  -X POST "$BASE/api/auth/callback/credentials" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  --data-urlencode "csrfToken=$CSRF2" \
  --data-urlencode "username=demo" \
  --data-urlencode "password=wrongpass" \
  --data-urlencode "redirect=false" \
  --data-urlencode "json=true"
echo "session after bad login (must have no user):"
curl -s -b /tmp/apex-jar2.txt "$BASE/api/auth/session" | python3 -m json.tool

echo "== 6) old email login must now FAIL (demo@apexjee.app no longer an identity) =="
CSRF3=$(curl -s -c /tmp/apex-jar3.txt "$BASE/api/auth/csrf" | python3 -c "import sys,json;print(json.load(sys.stdin)['csrfToken'])")
curl -s -b /tmp/apex-jar3.txt -o /dev/null -w "status: %{http_code} redirect: %{redirect_url}\n" \
  -X POST "$BASE/api/auth/callback/credentials" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  --data-urlencode "csrfToken=$CSRF3" \
  --data-urlencode "username=demo@apexjee.app" \
  --data-urlencode "password=demo1234" \
  --data-urlencode "redirect=false" \
  --data-urlencode "json=true"

echo "== 7) register a fresh user (no email) =="
curl -s -X POST "$BASE/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Runner","username":"testrunner","password":"testpass123"}' | python3 -m json.tool

echo "== 8) duplicate username must be rejected =="
curl -s -X POST "$BASE/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"name":"Imposter","username":"testrunner","password":"testpass123"}' | python3 -m json.tool

echo "== 9) invalid username format rejected =="
curl -s -X POST "$BASE/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"name":"Bad","username":"ab","password":"testpass123"}' | python3 -m json.tool

echo "== 10) new user can sign in =="
CSRF4=$(curl -s -c /tmp/apex-jar4.txt "$BASE/api/auth/csrf" | python3 -c "import sys,json;print(json.load(sys.stdin)['csrfToken'])")
curl -s -b /tmp/apex-jar4.txt -c /tmp/apex-jar4.txt -o /dev/null -w "status: %{http_code} redirect: %{redirect_url}\n" \
  -X POST "$BASE/api/auth/callback/credentials" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  --data-urlencode "csrfToken=$CSRF4" \
  --data-urlencode "username=testrunner" \
  --data-urlencode "password=testpass123" \
  --data-urlencode "redirect=false" \
  --data-urlencode "json=true"
curl -s -b /tmp/apex-jar4.txt "$BASE/api/auth/session" | python3 -m json.tool
