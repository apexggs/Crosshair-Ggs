<div align="center">

<img src="assets/banner.svg" width="100%" alt="Crosshair Ggs: free crosshair overlay for Windows">

<img src="https://readme-typing-svg.demolab.com?font=Space+Grotesk&weight=700&size=24&duration=2600&pause=900&color=22E5FF&center=true&vCenter=true&width=700&lines=883+built-in+crosshairs;2D+%2B+3D+aim+trainer;Instant+replay+%26+voice+clipping;Custom+cursor+and+resolution+tools" alt="883 crosshairs, aim trainer, instant replay, custom cursor and resolution tools">

[![Stars](https://img.shields.io/github/stars/apexggs/Crosshair-Ggs?style=for-the-badge&color=ffe600&labelColor=0f0f0f)](https://github.com/apexggs/Crosshair-Ggs/stargazers)
[![Forks](https://img.shields.io/github/forks/apexggs/Crosshair-Ggs?style=for-the-badge&color=22e5ff&labelColor=0f0f0f)](https://github.com/apexggs/Crosshair-Ggs/forks)
[![Downloads](https://img.shields.io/github/downloads/apexggs/Crosshair-Ggs/total?style=for-the-badge&color=38ff6a&labelColor=0f0f0f)](https://github.com/apexggs/Crosshair-Ggs/releases)
[![Release](https://img.shields.io/github/v/release/apexggs/Crosshair-Ggs?style=for-the-badge&color=ff4fd8&labelColor=0f0f0f)](https://github.com/apexggs/Crosshair-Ggs/releases/latest)

![Windows](https://img.shields.io/badge/Windows-0078D6?style=flat-square)
![Electron](https://img.shields.io/badge/Electron-38.2.0-47848F?style=flat-square&logo=electron&logoColor=white)
![Version](https://img.shields.io/badge/version-1.42.0-white?style=flat-square)
[![Discord](https://img.shields.io/badge/Discord-Join-5865F2?style=flat-square&logo=discord&logoColor=white)](https://discord.gg/WwW9Pdw4f2)

**[⬇️ Download](https://github.com/apexggs/Crosshair-Ggs/releases/latest)** · **[✨ Features](#-features)** · **[⌨️ Hotkeys](#️-default-hotkeys)** · **[🛠️ Build](#️-build-from-source)** · **[💬 Discord](https://discord.gg/WwW9Pdw4f2)**

</div>

---

## ✨ Features

### 🎯 Crosshairs

- **883 built-in presets**: Classic, Tactical, Neon, Animated, Recoil and Bullet drop
- **Full editor**: color, size, gap, thickness, arm length, dot, outline, rotation, opacity
- **7 animations**: spin, orbit, pulse, breathe, swing, blink, rainbow
- **6 recoil effects**: kick, shake, burst, bounce, expand, twist
- **Photo crosshairs**: upload your own PNG, JPG, WebP or GIF
- **Share codes**: copy a `CH-…` code and import it on another PC (not for photo crosshairs)
- Save favorites, search, and filter by category
- Position offset, global size, and follow the screen your mouse is on

### 🏹 Aim trainer

| 2D modes | 3D modes |
|---|---|
| Gridshot | Tracking |
| Flick | Advanced Tracking |
| Tracking | Gridshot |
| Reaction | Flick |
| | Reflex |

- 2D: Pistol, Rifle, SMG and Sniper, Hipfire or ADS, 30 / 60 / 120 seconds
- 3D: sensitivity presets for Valorant, CS2, Apex, Overwatch, Call of Duty and Fortnite
- Personal bests and a 7-day practice chart

### ⌨️ Macros

- One key or mouse button presses any number of keys and buttons
- Press once, keep held down, or press and release over and over
- Hold to run or press to start and stop, with an optional timer
- <kbd>End</kbd> switches all macros on or off

### 🎬 Clips and recording

- **Instant replay**: save the last 15 seconds up to 5 minutes
- **Screen recording** to MP4, at screen size, 1440p, 1080p or 720p, 30 or 60 FPS
- PC sound and microphone capture
- **Voice clip**: say your phrase to save a replay (up to 5 phrases, Windows speech recognition, works offline)
- Stretched 4:3 to 16:9 scaling
- Built-in clip library with replays, recordings and favorites

### 🖱️ Cursor maker

- Use a photo, a preset or your active crosshair as the Windows cursor
- Set size, zoom and click point, and choose which pointer states change
- Export as `.cur`, or restore your original cursors

### 🖥️ Resolution tool

- Switch resolution, refresh rate and scaling, and save custom sizes
- Reverts automatically after 15 seconds unless you keep the change

### 💬 Extras

- Discord Rich Presence with game detection
- In-game popup showing your clip hotkeys
- System tray, start with Windows, reduced animations, button sounds

## ⌨️ Default hotkeys

| Action | Key |
|---|---|
| Show / hide crosshair | <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>Z</kbd> |
| Save instant replay | <kbd>Alt</kbd> + <kbd>F10</kbd> |
| Start / stop recording | <kbd>Alt</kbd> + <kbd>F9</kbd> |
| Aim key | <kbd>Mouse 2</kbd> |
| Fire key | <kbd>Mouse 1</kbd> |

## 🚀 Install

1. Download `CrosshairGgs-Setup.exe` from [Releases](https://github.com/apexggs/Crosshair-Ggs/releases/latest).
2. Run the installer.
3. Pick a crosshair and start your game.

> [!TIP]
> If the crosshair does not show over a game, try **borderless windowed** mode. If hotkeys do not work in a game, right-click the tray icon and choose **Restart as administrator**.

## 🛠️ Build from source

Needs Windows and Node.js 22.

```bash
git clone https://github.com/apexggs/Crosshair-Ggs.git
cd Crosshair-Ggs
npm install
npm start          # run the app
npm run build      # installer in dist/
```

## 🔒 What the app accesses

- **Keyboard and mouse**: watched system-wide so hotkeys work inside games
- **Screen and audio**: captured for recording and instant replay
- **Microphone**: used for voice clip, mic recording and the mic test
- **Internet**: downloads Discord's detectable games list and game logos for Rich Presence

> [!IMPORTANT]
> Check the rules of your game before using any overlay. Some games or anti-cheat systems may not allow them.

---

<div align="center">

<img src="assets/icon.png" width="90" alt="Crosshair Ggs icon">

</div>
