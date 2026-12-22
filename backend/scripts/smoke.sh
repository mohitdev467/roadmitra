#!/usr/bin/env bash
# End-to-end API smoke test against a seeded local backend.
set -euo pipefail
API=${API:-http://localhost:4000/api/v1}
j() { python3 -c "import sys,json;d=json.load(sys.stdin);print(eval(sys.argv[1]))" "$1"; }
login() { curl -s -XPOST "$API/auth/login" -H 'content-type: application/json' -d "{\"email\":\"$1\",\"password\":\"$2\"}" | j "d['accessToken']"; }
call() { local tok=$1 method=$2 path=$3 body=${4:-}; curl -s -X "$method" "$API$path" -H "authorization: Bearer $tok" -H 'content-type: application/json' ${body:+-d "$body"}; }

C=$(login customer@roadmitra.in Demo@12345)
M=$(login mechanic@roadmitra.in Demo@12345)
A=$(login admin@roadmitra.in Admin@12345)
echo "logins ok"
for b in $(call "$C" GET /bookings/active | python3 -c "import sys,json;r=sys.stdin.read().strip();d=json.loads(r) if r else None;print(' '.join(x['id'] for x in (d if isinstance(d,list) else [d] if d else [])))"); do
  call "$A" POST "/bookings/$b/cancel" '{"reason":"Smoke test cleanup"}' > /dev/null
done

SVC=$(curl -s "$API/services?vehicleType=BIKE" | j "[s['id'] for s in d if s['category']=='EMERGENCY' and s['name']=='Tyre Puncture Repair'][0]")

B=$(call "$C" POST /bookings '{"vehicleType":"BIKE","vehicleNumber":"MH12AB1234","issueDescription":"Rear tyre puncture near college","latitude":18.531,"longitude":73.848,"address":"FC Road, Pune"}')
BID=$(echo "$B" | j "d['id']")
OTP=$(echo "$B" | j "d.get('otp') or d.get('arrivalOtp')")
echo "booking $BID otp=$OTP"

call "$M" GET /bookings/open | j "'open for mechanic: '+str(len(d))"
call "$M" POST "/bookings/$BID/accept" | j "'accept -> '+d['status']"
call "$C" GET "/bookings/$BID" | j "'customer sees mechanic phone: '+str((d.get('mechanic') or {}).get('phone'))"
call "$C" POST "/bookings/$BID/messages" '{"body":"Call me on 9876543210 or pay to abc@ybl"}' | j "'chat masked: '+d['body']"
TOKEN=$(call "$C" POST "/bookings/$BID/share" | j "d.get('token') or d")
curl -s "$API/track/$TOKEN" | j "'public track -> '+d['status']+' mechanic='+str((d.get('mechanic') or {}).get('name'))"
call "$C" POST /safety/sos "{\"bookingId\":\"$BID\",\"lat\":18.53,\"lng\":73.84,\"note\":\"Smoke test SOS\"}" | j "'sos -> '+str(d.get('status') or d)"
call "$M" POST "/bookings/$BID/arrive" "{\"otp\":\"$OTP\"}" | j "'arrive -> '+d['status']"
call "$M" POST "/bookings/$BID/quote" "{\"items\":[{\"title\":\"Puncture repair\",\"amount\":140,\"kind\":\"LABOUR\",\"serviceItemId\":\"$SVC\"},{\"title\":\"Tube\",\"amount\":250,\"kind\":\"PART\"}]}" | j "'quote -> '+d['status']+' items='+str([(i['title'],i.get('aboveStandard')) for i in d['quoteItems']])"
call "$M" POST "/bookings/$BID/quote" '{"items":[{"title":"Tyre","amount":900,"kind":"PART"}]}' | j "'part >500 without bill -> '+str(d.get('message'))"
call "$C" POST "/bookings/$BID/quote/respond" '{"approve":true}' | j "'approve -> '+d['status']"
call "$M" POST "/bookings/$BID/complete" | j "'complete -> '+d['status']+' total='+str(d.get('totalAmount'))+' commission='+str(d.get('commissionAmount'))"
call "$M" POST "/payments/cash" "{\"bookingId\":\"$BID\"}" | j "'cash -> '+str(d.get('status') or d)"
call "$M" GET /wallet | j "'wallet -> '+str(d)"
call "$A" GET /dashboard/admin | j "'admin dash -> sos='+str(d['safety'])+' dues='+str(d['partnerDues'])+' members='+str(d['memberships'])"

D=$(curl -s "$API/services?vehicleType=BIKE" | j "[s['id'] for s in d if s['category']=='DOORSTEP'][0]")
SLOT=$(python3 -c "import datetime as t;n=t.datetime.now(t.timezone(t.timedelta(hours=5,minutes=30)))+t.timedelta(days=1);print(n.replace(hour=11,minute=0,second=0,microsecond=0).isoformat())")
DB=$(call "$C" POST /bookings "{\"type\":\"DOORSTEP\",\"vehicleType\":\"BIKE\",\"vehicleNumber\":\"MH12AB1234\",\"issueDescription\":\"Regular service due\",\"latitude\":18.531,\"longitude\":73.848,\"address\":\"FC Road, Pune\",\"serviceItemId\":\"$D\",\"scheduledAt\":\"$SLOT\"}")
DBID=$(echo "$DB" | j "d['id']")
echo "$DB" | j "'doorstep -> '+d['status']+' visitFee='+str(d.get('visitFee'))+' at '+str(d.get('scheduledAt'))"
call "$C" POST "/bookings/$DBID/cancel" '{"reason":"Plans changed"}' | j "'doorstep cancel -> '+d['status']+' fee='+str(d.get('cancellationFee'))"
echo "SMOKE DONE"
