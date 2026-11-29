#!/bin/bash
# E2E test of the split Sheets / Short Notes API against the running dev server (logged in as demo).
set -u
BASE="http://localhost:3000"
JAR="/tmp/sheets-jar.txt"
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

echo "== 1) list current kinds (expect PDF=21, NOTE=5) =="
curl -s -b "$JAR" "$BASE/api/sheets" | python3 -c "
import sys, json, collections
d = json.load(sys.stdin)['sheets']
c = collections.Counter(s['kind'] for s in d)
print('total:', len(d), '| PDF:', c['PDF'], '| NOTE:', c['NOTE'])
print('NOTE titles:', sorted(s['title'] for s in d if s['kind'] == 'NOTE'))"

echo "== 2) upload PDF as kind=NOTE (short notes PDF) =="
UP=$(curl -s -b "$JAR" -X POST "$BASE/api/sheets" \
  -F "file=@$TEST_PDF;type=application/pdf" \
  -F "kind=NOTE" \
  -F "title=Test Notes PDF" \
  -F "subject=PHYSICS" \
  -F "chapter=Simple Harmonic Motion" \
  -F "description=Temporary e2e notes PDF")
echo "$UP" | python3 -c "import sys,json;d=json.load(sys.stdin);print('kind:',d['kind'],'| fileName:',d['fileName'],'| size:',d['sizeBytes'])"
NOTE_ID=$(echo "$UP" | python3 -c "import sys,json;print(json.load(sys.stdin)['id'])")
echo "created note id: $NOTE_ID"

echo "== 3) upload PDF without kind field (defaults to PDF sheet) =="
UP2=$(curl -s -b "$JAR" -X POST "$BASE/api/sheets" \
  -F "file=@$TEST_PDF;type=application/pdf" \
  -F "title=Test Formula Sheet" \
  -F "subject=MATHEMATICS")
echo "$UP2" | python3 -c "import sys,json;d=json.load(sys.stdin);print('kind:',d['kind'],'| fileName:',d['fileName'])"
PDF_ID=$(echo "$UP2" | python3 -c "import sys,json;print(json.load(sys.stdin)['id'])")

echo "== 4) create a written note (JSON) =="
UP3=$(curl -s -b "$JAR" -X POST "$BASE/api/sheets" \
  -H "Content-Type: application/json" \
  -d '{"title":"Test Written Note","subject":"GENERAL","noteContent":"Remember $E = mc^2$."}')
echo "$UP3" | python3 -c "import sys,json;d=json.load(sys.stdin);print('kind:',d['kind'],'| fileName:',d['fileName'],'| noteChars:',len(d['noteContent']))"
WRITTEN_ID=$(echo "$UP3" | python3 -c "import sys,json;print(json.load(sys.stdin)['id'])")

echo "== 5) notes PDF: open inline headers =="
curl -s -b "$JAR" -o /dev/null -D - "$BASE/api/sheets/$NOTE_ID/file" | rg -i "HTTP/|content-type|content-disposition|content-length"

echo "== 6) notes PDF: download header =="
curl -s -b "$JAR" -o /dev/null -D - "$BASE/api/sheets/$NOTE_ID/file?download=1" | rg -i "content-disposition"

echo "== 7) kind filter query (?kind=NOTE) =="
curl -s -b "$JAR" "$BASE/api/sheets?kind=NOTE" | python3 -c "
import sys, json
d = json.load(sys.stdin)['sheets']
print('kind=NOTE rows:', len(d), '| all NOTE:', all(s['kind'] == 'NOTE' for s in d))"

echo "== 8) PATCH the notes PDF metadata =="
curl -s -b "$JAR" -X PATCH "$BASE/api/sheets/$NOTE_ID" \
  -H "Content-Type: application/json" \
  -d '{"title":"Test Notes PDF v2","description":"updated desc"}' | python3 -c "import sys,json;d=json.load(sys.stdin);print('title:',d['title'],'| desc:',d['description'],'| kind still:',d['kind'])"

echo "== 9) PATCH written note content =="
curl -s -b "$JAR" -X PATCH "$BASE/api/sheets/$WRITTEN_ID" \
  -H "Content-Type: application/json" \
  -d '{"noteContent":"Updated $v = u + at$."}' | python3 -c "import sys,json;d=json.load(sys.stdin);print('noteChars:',len(d['noteContent']))"

echo "== 10) unauthorized blocked (no cookie) =="
curl -s -o /dev/null -w "no-cookie file: %{http_code}\n" "$BASE/api/sheets/$NOTE_ID/file"
curl -s -o /dev/null -w "no-cookie list: %{http_code}\n" "$BASE/api/sheets"

echo "== 11) cleanup test rows =="
for ID in "$NOTE_ID" "$PDF_ID" "$WRITTEN_ID"; do
  curl -s -b "$JAR" -X DELETE "$BASE/api/sheets/$ID" | python3 -c "import sys,json;print('deleted:',json.load(sys.stdin))"
done
curl -s -b "$JAR" "$BASE/api/sheets" | python3 -c "
import sys, json, collections
d = json.load(sys.stdin)['sheets']
c = collections.Counter(s['kind'] for s in d)
print('final: PDF:', c['PDF'], '| NOTE:', c['NOTE'])"
