#!/bin/bash
# E2E test of the PYQs API against the running dev server (logged in as demo).
set -u
BASE="http://localhost:3000"
JAR="/tmp/pyq-jar.txt"
TEST_PDF="/home/z/my-project/public/pdfs/shm.pdf"   # any small real PDF, deleted at the end
rm -f "$JAR"

echo "== 0) login demo =="
CSRF=$(curl -s -c "$JAR" "$BASE/api/auth/csrf" | python3 -c "import sys,json;print(json.load(sys.stdin)['csrfToken'])")
curl -s -b "$JAR" -c "$JAR" -o /dev/null -w "login: %{http_code}\n" \
  -X POST "$BASE/api/auth/callback/credentials" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  --data-urlencode "csrfToken=$CSRF" \
  --data-urlencode "username=demo" \
  --data-urlencode "password=demo1234" \
  --data-urlencode "redirect=false" --data-urlencode "json=true"

echo "== 1) list (should be empty) =="
curl -s -b "$JAR" "$BASE/api/pyqs" | python3 -m json.tool

echo "== 2) upload a test paper (multipart) =="
UP=$(curl -s -b "$JAR" -X POST "$BASE/api/pyqs" \
  -F "file=@$TEST_PDF;type=application/pdf" \
  -F "title=JEE Main 2024 — Physics (test)" \
  -F "subject=PHYSICS" \
  -F "year=2024" \
  -F "exam=MAIN" \
  -F "description=Temporary e2e test paper")
echo "$UP" | python3 -m json.tool
PYQ_ID=$(echo "$UP" | python3 -c "import sys,json;print(json.load(sys.stdin)['id'])")
echo "created id: $PYQ_ID"

echo "== 3) list again (1 item) =="
curl -s -b "$JAR" "$BASE/api/pyqs" | python3 -c "import sys,json;d=json.load(sys.stdin)['pyqs'];print(len(d),'paper(s):',d[0]['title'],d[0]['year'],d[0]['exam'])"

echo "== 4) open inline (headers) =="
curl -s -b "$JAR" -o /dev/null -D - "$BASE/api/pyqs/$PYQ_ID/file" | rg -i "HTTP/|content-type|content-disposition|content-length"

echo "== 5) download (headers) =="
curl -s -b "$JAR" -o /dev/null -D - "$BASE/api/pyqs/$PYQ_ID/file?download=1" | rg -i "content-disposition"

echo "== 6) PATCH metadata =="
curl -s -b "$JAR" -X PATCH "$BASE/api/pyqs/$PYQ_ID" \
  -H "Content-Type: application/json" \
  -d '{"title":"JEE Advanced 2023 — Paper 1","year":2023,"exam":"ADVANCED"}' | python3 -m json.tool

echo "== 7) unauthorized access blocked (no cookie) =="
curl -s -o /dev/null -w "no-cookie file: %{http_code}\n" "$BASE/api/pyqs/$PYQ_ID/file"
curl -s -o /dev/null -w "no-cookie list: %{http_code}\n" "$BASE/api/pyqs"

echo "== 8) delete test paper =="
curl -s -b "$JAR" -X DELETE "$BASE/api/pyqs/$PYQ_ID" | python3 -m json.tool
curl -s -b "$JAR" "$BASE/api/pyqs" | python3 -c "import sys,json;print('remaining:',len(json.load(sys.stdin)['pyqs']))"
