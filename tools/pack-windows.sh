#!/usr/bin/env bash
# Puts the built program, the pages and the core into one folder: tools/pack-windows.sh <folder with xray.exe, wintun.dll and the .dat files> <core version>
set -euo pipefail
cd "$(dirname "$0")/.."
out=dist/AlirewaVPN
rm -rf "$out"; mkdir -p "$out/core"
cp windows/bin/Release/net48/{AlirewaVPN.exe,AlirewaVPN.exe.config,Microsoft.Web.WebView2.Core.dll,Microsoft.Web.WebView2.WinForms.dll} "$out/"
cp windows/bin/Release/net48/runtimes/win-x64/native/WebView2Loader.dll "$out/"
cp -r ui "$out/ui"
cp "$1/xray.exe" "$1/wintun.dll" "$out/core/"
node tools/geo.mjs "$1" "$out/core"
echo "$2" > "$out/core/version.txt"
cp LICENSE "$out/LICENSE.txt"
