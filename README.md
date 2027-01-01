<div align="center">

<img src="docs/logo.svg" width="72" alt="">

# Alirewa VPN

**One button for your own servers, WARP and Mozilla VPN. For Android and Windows.**

Paste the ID you got from your [Alirewa panel](https://github.com/Alirewa/Alirewa-VPN-Panel) and connect.
The app finds the fastest way by itself and moves to another one when it stops working.

[English](README.md) · [فارسی](README.fa.md)

[![build](https://github.com/Alirewa/Alirewa-VPN-Client/actions/workflows/build.yml/badge.svg)](https://github.com/Alirewa/Alirewa-VPN-Client/actions/workflows/build.yml)
[![release](https://img.shields.io/github/v/release/Alirewa/Alirewa-VPN-Client?color=0e7c7b)](https://github.com/Alirewa/Alirewa-VPN-Client/releases/latest)
[![MIT license](https://img.shields.io/badge/license-MIT-0e7c7b)](LICENSE)

### [Download the newest version](https://github.com/Alirewa/Alirewa-VPN-Client/releases/latest)

</div>

<p align="center"><img src="docs/desktop.png" alt="Alirewa VPN on Windows, connected to Germany through Iran"></p>

## Install

| Device | File |
| --- | --- |
| Android, most phones | `android-arm64-v8a.apk` |
| Android, older phones | `android-armeabi-v7a.apk` |
| Android, not sure which | `android-universal.apk` |
| Windows 10 and 11 | `windows-setup.exe` |
| Windows, without installing | `windows-portable.zip` |

Windows may say that the publisher is unknown, because the file has no paid certificate. Choose **More info**, then **Run anyway**.

## Connect in three steps

1. Open your page from the Alirewa panel and press **Open in Alirewa VPN**, or copy the subscription ID. It starts with `AL1`.
2. Paste it in the app. The app asks your panel whether the ID is right and shows your data and days left.
3. Press the button.

No Alirewa panel? Open **Configs** and paste any link: VLESS, VMess, Trojan, Shadowsocks, Hysteria2, WireGuard, SOCKS, HTTP, a subscription link, or a whole Xray config.

<p align="center"><img src="docs/phone.png" alt="Connect, servers and settings on a phone"></p>

## What it does

- **Picks the way for you.** Every server and protocol is checked while you are connected, and traffic moves to the fastest one that works.
- **WARP**, by itself or through your own server.
- **Mozilla VPN with your own Mozilla account**, with a choice of country. The app is unofficial and not connected to Mozilla. You sign in on Mozilla's own page and the app never sees your password.
- **Clean Cloudflare addresses.** It tests them from your own internet and makes configs for the best ones. This needs a server with a domain behind Cloudflare.
- **Iranian sites go direct**, so banks and local sites keep working. You can add sites of your own.
- **Choose the apps** that use the VPN, on Android.
- **System proxy or the whole computer**, on Windows.
- Ad blocking, split connection start, DNS choice, IPv6, MTU, sharing with your home network, and a backup file.
- A quick settings button and Android TV support.
- English and Persian, dark and light.

## Privacy

The app has no account, no ads and no statistics. It talks to your panel, to the service you connect with, to GitHub to see whether a new version is out, and to a few test addresses to measure speed. Your subscription and sign-ins stay on your device. On Windows they are encrypted for your Windows user.

## Build it yourself

[build.yml](.github/workflows/build.yml) has every step. Windows needs the .NET SDK, Android needs JDK 17 and Gradle. The screens are plain HTML, CSS and JavaScript in `ui/`, shared by both:

```bash
node tests/dev.mjs                  # the screens in a browser, with made-up data
node --test "tests/*.test.mjs"      # the shared core
```

| Folder | What is in it |
| --- | --- |
| `ui/` | Screens, and the part that reads links and writes configs |
| `windows/` | The Windows program and its installer |
| `android/` | The Android app |
| `tests/` | Tests, also with a real core, a real window and an Android emulator |

## Licence

[MIT](LICENSE), made by [Alirewa](https://github.com/Alirewa). The app uses [Xray-core](https://github.com/XTLS/Xray-core) (MPL 2.0), [AndroidLibXrayLite](https://github.com/2dust/AndroidLibXrayLite) (LGPL 3.0), [Wintun](https://www.wintun.net), the [Vazirmatn](https://github.com/rastikerdar/vazirmatn) font (OFL) and [circle-flags](https://github.com/HatScripts/circle-flags) (MIT).
