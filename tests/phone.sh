#!/usr/bin/env bash
# Uses the app on an Android emulator like a person: add a config, connect, surf, disconnect.
set -uo pipefail
mkdir -p shots srv; APP=ir.alirewa.vpn ID=b831381d-6324-4d53-ad4f-8cda48b30811 BAD=0
check() { local name=$1; shift; if "$@"; then echo "PASS  $name"; else echo "FAIL  $name"; BAD=1; fi; }
dump() { adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb exec-out cat /sdcard/ui.xml >shots/ui.xml
  # A slow emulator says that its own launcher does not answer, and that box covers the app. Ours has to answer.
  if grep -q "Pixel Launcher isn\|System UI isn" shots/ui.xml; then python3 - <<'PY' | xargs -r adb shell input tap
import re
m = re.search(r'text="Wait"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', open("shots/ui.xml").read())
if m: a, b, c, d = map(int, m.groups()); print((a + c) // 2, (b + d) // 2)
PY
  fi; }
# The middle of the first thing on the screen whose words match.
at() { dump; python3 - "$1" <<'PY'
import re, sys, xml.etree.ElementTree as E
try: root = E.parse("shots/ui.xml")
except E.ParseError: sys.exit(1)
for n in root.iter("node"):
    if re.fullmatch(sys.argv[1], (n.get("text") or n.get("content-desc") or "").strip()):
        a, b, c, d = map(int, re.findall(r"\d+", n.get("bounds")))
        if c > a and d > b: print((a + c) // 2, (b + d) // 2); sys.exit()
sys.exit(1)
PY
}
sees() { for _ in $(seq "${2:-15}"); do at "$1" >/dev/null && return 0; sleep 1; done; return 1; }
tap() { local p; for _ in $(seq 10); do p=$(at "$1") && { adb shell input tap $p; sleep 1; return 0; }; sleep 1; done; return 1; }
# A slow emulator loses a touch now and then: touch again until the next thing is there.
leads() { local _; for _ in 1 2 3 4; do tap "$1" && sees "$2" 5 && return 0; done; shot "lost-${1//[^A-Za-z]/}"; return 1; }
keyboard() { adb shell dumpsys input_method | grep -q "mInputShown=true"; }
# Typed letters get lost while the keyboard is still coming up: wait for it, then look at what arrived.
write() { local _ i; for _ in 1 2 3 4; do
    tap "$FIELD|vless://.*"; for i in $(seq 15); do keyboard && break; sleep 1; done; sleep 2
    adb shell input keycombination 113 29; adb shell input keyevent KEYCODE_DEL
    adb shell "input text '$1'"; sleep 2; at "${1//[?]/[?]}" >/dev/null && return 0
  done; shot lost-text; return 1; }
shot() { adb exec-out screencap -p >"shots/$1.png"; }
vpn() { adb shell dumpsys connectivity | grep -q "VPN CONNECTED\|type: VPN\[.*CONNECTED"; }
off() { for _ in $(seq 15); do vpn || return 0; sleep 1; done; return 1; }

curl -fsSL --retry 3 -o srv/x.zip "https://github.com/XTLS/Xray-core/releases/download/v$XRAY/Xray-linux-64.zip" && unzip -qo srv/x.zip xray -d srv
echo '{"log":{"access":"'"$PWD"'/srv/access.log"},"inbounds":[{"listen":"0.0.0.0","port":23456,"protocol":"vless","settings":{"clients":[{"id":"'$ID'"}],"decryption":"none"}}],"outbounds":[{"protocol":"freedom"}]}' >srv/c.json
srv/xray run -c srv/c.json >srv/log 2>&1 &
adb install -g dist/*universal.apk
adb shell appops set $APP ACTIVATE_VPN allow
adb logcat -c
adb logcat >shots/logcat.txt 2>/dev/null & LOG=$!
adb shell am start -W -n $APP/.MainActivity
sees "Accounts" 20 || { adb shell input keyevent KEYCODE_HOME; sleep 3; adb shell am start -W -n $APP/.MainActivity; }
check "the app opens" sees "Accounts" 40
shot 1-first
FIELD=".*subscription link, or the text of a file.*|vless://"
check "accounts tab" leads "Accounts" "Configs.*"
check "configs" leads "Configs.*" "$FIELD"
check "the config is written" write "vless://$ID@10.0.2.2:23456?encryption=none&type=tcp&security=none#Test"
sleep 2; keyboard && adb shell input keyevent KEYCODE_BACK; sleep 1
check "add" leads "Add" "Connect"
shot 2-added
check "connect" tap "Connect"
check "it says connected" sees "Connected|You are connected.*" 30
shot 3-on
check "android shows the vpn" vpn
adb shell "printf 'GET /cdn-cgi/trace HTTP/1.0\r\nHost: www.cloudflare.com\r\n\r\n' | timeout 20 nc www.cloudflare.com 80" >shots/trace.txt 2>&1
# The app keeps the address a program asked for, so the server's log has the site's address and not its name.
SITE='accepted tcp:(www\.cloudflare\.com|104\.16\.12[34]\.96|\[2606:4700::6810:7[bc]60\]):80( |$)'
check "a site opens" grep -q ^HTTP/1 shots/trace.txt
check "it went through the server" grep -qE "$SITE" srv/access.log
check "disconnect" tap "Disconnect"
check "the vpn is gone" off
check "connect again" tap "Connect"; check "it says connected again" sees "Connected" 30; check "disconnect again" tap "Disconnect"; check "the vpn is gone again" off
check "settings" leads "Settings" "Routing.*"; check "routing" leads "Routing.*" "Iranian sites go direct.*"; shot 5-routing
adb shell input keyevent KEYCODE_BACK; check "back goes to settings" sees "DNS"
shot 4-off
check "it always answers" bash -c "! adb logcat -d | grep 'ANR in $APP'"
check "no crash" bash -c "! adb logcat -d | grep -A12 'FATAL EXCEPTION\|Fatal signal' | grep -B2 -A12 $APP"
kill $LOG 2>/dev/null
# Who ended the app, when it went away in the middle.
if [ $BAD = 1 ]; then grep -aE "(Killing|Force stopping|Process|died|has died).*$APP|installPackage|PackageUpdate|WebViewUpdate|Renderer process|Render process|lowmemorykiller" shots/logcat.txt | head -40 | cut -c1-260; fi
if [ $BAD = 1 ]; then tap "Logs.*"; sleep 2; dump; shot 6-logs; adb logcat -d | grep -i "alirewa\|chromium\|GoLog\|ANR in\|am_kill\|Killing" | grep -v nativeloader | tail -60; tail -5 srv/log; tail -25 srv/access.log; grep -o 'text="[^"]\+"\|content-desc="[^"]\+"' shots/ui.xml | head -40; fi
exit $BAD
