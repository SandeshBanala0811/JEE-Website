#!/bin/bash
# E2E: per-user delete scopes against the PRODUCTION server on :3000.
# T1 (USER) creates a note, deletes it -> gone only for T1, still visible to T2.
# T2 (promoted ADMIN) deletes it -> hard-deleted for everyone.
set -u
cd /home/z/my-project
BASE=http://localhost:3000
PASS=0; FAIL=0
ck() { # ck <label> <expected> <actual>
  if [ "$2" = "$3" ]; then echo "  PASS  $1"; PASS=$((PASS+1))
  else echo "  FAIL  $1  (expected: $2 | got: $3)"; FAIL=$((FAIL+1)); fi
}

login() { # login <jar> <username> <password> -> echoes session name
  local JAR=$1 U=$2 P=$3
  rm -f "$JAR"
  local CSRF=$(curl -s -c "$JAR" $BASE/api/auth/csrf | python3 -c "import sys,json;print(json.load(sys.stdin)['csrfToken'])")
  curl -s -b "$JAR" -c "$JAR" -o /dev/null -X POST $BASE/api/auth/callback/credentials \
    -H "Content-Type: application/x-www-form-urlencoded" \
    --data-urlencode "csrfToken=$CSRF" --data-urlencode "username=$U" \
    --data-urlencode "password=$P" --data-urlencode "callbackUrl=$BASE/" \
    --data-urlencode "json=true"
  curl -s -b "$JAR" $BASE/api/auth/session | python3 -c "import sys,json;d=json.load(sys.stdin);print(d.get('user',{}).get('name','NONE'))"
}

TS=$(date +%s)
T1="prodcheck1$TS"; T2="prodcheck2$TS"   # usernames (letters+digits, >=3 chars)
PW="temporary-pass-9"

echo "== register two throwaway accounts =="
set -a; . ./.env; set +a
R1=$(curl -s -o /dev/null -w "%{http_code}" -X POST $BASE/api/auth/register -H 'Content-Type: application/json' \
  -d "{\"name\":\"ProdCheck One\",\"username\":\"$T1\",\"password\":\"$PW\",\"inviteCode\":\"$INVITE_CODE\"}")
R2=$(curl -s -o /dev/null -w "%{http_code}" -X POST $BASE/api/auth/register -H 'Content-Type: application/json' \
  -d "{\"name\":\"ProdCheck Two\",\"username\":\"$T2\",\"password\":\"$PW\",\"inviteCode\":\"$INVITE_CODE\"}")
ck "register T1" "201" "$R1"; ck "register T2" "201" "$R2"

echo "== logins =="
N1=$(login /tmp/jar1.txt "$T1" "$PW"); N2=$(login /tmp/jar2.txt "$T2" "$PW")
ck "T1 session" "ProdCheck One" "$N1"; ck "T2 session" "ProdCheck Two" "$N2"

echo "== T1 creates a note =="
RESP=$(curl -s -b /tmp/jar1.txt -X POST $BASE/api/sheets -H 'Content-Type: application/json' \
  -d '{"title":"PROD-DELETE-CHECK","subject":"GENERAL","noteContent":"temporary e2e verification note"}')
SID=$(echo "$RESP" | python3 -c "import sys,json;d=json.load(sys.stdin);print(d.get('sheet',d).get('id',''))" 2>/dev/null)
if [ -n "$SID" ]; then echo "  PASS  note created (id $SID)"; PASS=$((PASS+1)); else echo "  FAIL  note create: $RESP"; FAIL=$((FAIL+1)); exit 1; fi

echo "== T2 (still USER) can see it =="
VIS=$(curl -s -b /tmp/jar2.txt $BASE/api/sheets | python3 -c "import sys,json;d=json.load(sys.stdin);print(any(s['id']=='$SID' for s in d['sheets']))")
ck "visible to T2 before delete" "True" "$VIS"

echo "== T1 (USER) deletes it -> scope self =="
D1=$(curl -s -b /tmp/jar1.txt -X DELETE $BASE/api/sheets/$SID)
ck "self-scope response" '{"ok":true,"scope":"self"}' "$(echo $D1 | python3 -c "import sys,json;print(json.dumps(json.load(sys.stdin),separators=(',',':')))")"
G1=$(curl -s -b /tmp/jar1.txt $BASE/api/sheets | python3 -c "import sys,json;d=json.load(sys.stdin);print(any(s['id']=='$SID' for s in d['sheets']))")
ck "hidden from T1 after self-delete" "False" "$G1"
G2=$(curl -s -b /tmp/jar2.txt $BASE/api/sheets | python3 -c "import sys,json;d=json.load(sys.stdin);print(any(s['id']=='$SID' for s in d['sheets']))")
ck "STILL visible to T2 (user delete is private)" "True" "$G2"

echo "== promote T2 to ADMIN, re-login (role lives in the JWT) =="
node scripts/set-admin.mjs "$T2" > /dev/null
N2=$(login /tmp/jar2.txt "$T2" "$PW"); ck "T2 re-login" "ProdCheck Two" "$N2"

echo "== T2 (ADMIN) deletes it -> scope all =="
D2=$(curl -s -b /tmp/jar2.txt -X DELETE $BASE/api/sheets/$SID)
ck "all-scope response" '{"ok":true,"scope":"all"}' "$(echo $D2 | python3 -c "import sys,json;print(json.dumps(json.load(sys.stdin),separators=(',',':')))")"
G1=$(curl -s -b /tmp/jar1.txt $BASE/api/sheets | python3 -c "import sys,json;d=json.load(sys.stdin);print(any(s['id']=='$SID' for s in d['sheets']))")
ck "gone for T1 after admin delete" "False" "$G1"
ROW=$(node scripts/assert-deleted.mjs "$SID")
ck "DB: sheet + user-states purged" "clean" "$ROW"

echo "== cleanup throwaway accounts =="
node scripts/cleanup-prodcheck.mjs "$T1" "$T2"

echo "RESULT: $PASS passed, $FAIL failed"
[ "$FAIL" = "0" ]
