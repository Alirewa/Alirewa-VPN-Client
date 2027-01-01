<div align="center">

<img src="docs/logo.svg" width="72" alt="">

# Alirewa VPN: Xray client for Android and Windows

**One button for your own V2Ray and Xray servers, WARP and Mozilla VPN.**

Paste the ID you got from your [Alirewa panel](https://github.com/Alirewa/Alirewa-VPN-Panel) and connect.
The app finds the fastest way by itself and moves to another one when it stops working.

[English](README.md) · [فارسی](README.fa.md)

[![build](https://github.com/Alirewa/Alirewa-VPN-Client/actions/workflows/build.yml/badge.svg)](https://github.com/Alirewa/Alirewa-VPN-Client/actions/workflows/build.yml)
[![release](https://img.shields.io/github/v/release/Alirewa/Alirewa-VPN-Client?color=0e7c7b)](https://github.com/Alirewa/Alirewa-VPN-Client/releases/latest)
[![MIT license](https://img.shields.io/badge/license-MIT-0e7c7b)](LICENSE)

### [Download the newest version](https://github.com/Alirewa/Alirewa-VPN-Client/releases/latest)

[Install](#install) · [Connect](#connect-in-three-steps) · [Features](#what-it-does) · [Privacy](#privacy) · [Questions](#common-questions)

</div>

<p align="center"><img src="docs/desktop.png" alt="Alirewa VPN on Windows, connected to Germany through Iran"></p>

## Install

Every file is on the [releases page](https://github.com/Alirewa/Alirewa-VPN-Client/releases/latest). Its name starts with `AlirewaVPN` and the version.

| Device | File |
| --- | --- |
| Android, most phones | `android-arm64-v8a.apk` |
| Android, older phones | `android-armeabi-v7a.apk` |
| Android, not sure which | `android-universal.apk` |
| Windows 10 and 11 | `windows-setup.exe` |
| Windows, without installing | `windows-portable.zip` |

Windows may say that the publisher is unknown, because the file has no paid certificate. Choose **More info**, then **Run anyway**. You can compare the file with `SHA256SUMS.txt` on the same page first.

It needs Android 7 or newer.

## Connect in three steps

1. Open your page from the Alirewa panel and press **Add with one tap**. The app opens and adds the subscription. Or press **Copy subscription ID**, which gives a text that starts with `AL1`, and paste it in the app.
2. The app asks your panel whether the ID is right and shows your data and days left.
3. Press the round button.

On Windows, **Add with one tap** needs the version with the installer. With the portable one, paste the ID.

No Alirewa panel? Open **Configs** and paste any link: VLESS, VMess, Trojan, Shadowsocks, Hysteria2, WireGuard, SOCKS, HTTP, a subscription link, or a whole Xray config.

<p align="center"><img src="docs/phone.png" alt="Connect, servers and settings on a phone"></p>

## What it does

- **Picks the way for you.** Every server and protocol is checked while you are connected, and traffic moves to the fastest one that works.
- **Choose the method yourself, or leave it automatic.** Reality, XHTTP Reality, Hysteria2 Hidden and the others, through Iran or straight abroad.
- **Free configs, tested for you.** The app loads the public list of [V2ray-Configs](https://github.com/Alirewa/V2ray-Configs), tries it on your own network and keeps up to 50 that work.
- **WARP, ready without sign-up.** Where a network blocks WARP, the app connects it inside your own server.
- **Mozilla VPN with your own Mozilla account**, with a choice of country. The app is unofficial and not connected to Mozilla. You sign in on Mozilla's own page and the app never sees your password.
- **Clean Cloudflare addresses.** It tests them from your own internet and makes configs for the best ones. This needs a server with a domain behind Cloudflare.
- **Iranian sites go direct**, so banks and local sites keep working. You can add sites of your own.
- **Choose the apps** that use the VPN, on Android.
- **Three modes on Windows:** a plain proxy for the programs you choose, the system proxy, or TUN for the whole computer.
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

## Common questions

**Is there a version for iPhone, Mac or Linux?**
Not yet. On those, open your page from the panel and use one of the apps listed there.

**Does it work without the Alirewa panel?**
Yes. It takes configs and subscription links from any V2Ray or Xray server.

**It doesn't connect. What should I try?**
Test the servers in **Servers**, then turn on **Fragment** in **Settings**. The connection log in the same place shows the reason.

**Is the app free?**
Yes, and open source. WARP and Mozilla are services of other companies with their own terms.

## Related projects

- **[Alirewa VPN Panel](https://github.com/Alirewa/Alirewa-VPN-Panel)**: the panel for your own server, with an Iran tunnel, user limits and subscription links.
- **[V2ray-Configs](https://github.com/Alirewa/V2ray-Configs)**: a free subscription link, if you have no server.

## Contributing

Found a bug? [Open an issue](https://github.com/Alirewa/Alirewa-VPN-Client/issues). Please remove your addresses, IDs and links first. If the app helps you, a star helps others find it.

## License

[MIT](LICENSE), made by [Alirewa](https://github.com/Alirewa). The app uses [Xray-core](https://github.com/XTLS/Xray-core) (MPL 2.0), [AndroidLibXrayLite](https://github.com/2dust/AndroidLibXrayLite) (LGPL 3.0), [Wintun](https://www.wintun.net), the [Vazirmatn](https://github.com/rastikerdar/vazirmatn) font (OFL) and [circle-flags](https://github.com/HatScripts/circle-flags) (MIT).
