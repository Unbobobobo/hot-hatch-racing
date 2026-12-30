# Hot Hatch Racing

[简体中文](README.md) | **English**

<p align="center">
  <a href="https://hot-hatch-racing.pages.dev/"><img src="./play-now.svg" width="380" alt="Play Now"></a>
</p>

<p align="center">
  <a href="https://hot-hatch-racing.pages.dev/"><strong>Play in your browser</strong></a><br>
  Play on desktop or mobile. No installation required.
</p>

Take on seven AI drivers in **Race**, chase the track leader’s ghost in **Timer**, or practice manual gear changes on the 400 m straight in **Shift Drill**.

Downloaded the ZIP from GitHub? Extract it and open `index.html` in the root folder. It opens the same official game as the button above. Use the same driver code to continue on another computer, phone or browser.

[Privacy and driver codes](PRIVACY.md#privacy-and-driver-codes) · [Disclaimer and takedown policy](DISCLAIMER.md#disclaimer-and-notice-to-rights-holders)

## Controls

| Action | Keyboard |
| --- | --- |
| Steer left / right | ← / → |
| Accelerate | ↑ |
| Brake | ↓ or S |
| Reverse | Stop, release the throttle and hold ↓. Reverse is disabled in Shift Drill. |
| Handbrake | Space |
| Nitro | W |
| Shift down / up in manual mode | A / D |
| Reset the car | R |
| Pause / resume | P or Esc |

On mobile, the car accelerates automatically. Choose **Left-hand steer** or **Split steering** under **Settings → Display & Controls**.

**To switch to English**, select the gear icon in the top-right corner of the main menu, then choose **English** under **语言** (Language).

## Sync your progress

1. On the device with the most progress, open **Settings → Driver code**. If you already have a cloud save, choose **View driver code**. Otherwise, choose **Create cloud save**, keep a private copy of the full code, then select **Code saved. Enable sync**.
2. On the other device, open **Settings → Driver code → I have a code**. Enter the same private code and select **Check progress**.
3. If both devices have progress, compare the two saves and choose **Merge & sync**. The first merge keeps the higher value for each counter, combines trophies and keeps the fastest time for each course version. Your nickname and paint choices come from the cloud save. **Restore cloud save** replaces your local progress with the cloud copy. Both options back up your local save first.
4. Before switching devices, return to the main menu and check for **Synced**. You can also choose **Sync now** on the driver code screen. If you lose your connection, you can keep playing a game that has already loaded. Progress syncs when you reconnect. Offline times aren’t submitted to the leaderboard later.

**Anyone with your driver code can read and change your save.** Keep it out of public issues, screenshots, nicknames and URLs. Enter it only in the [official game](https://hot-hatch-racing.pages.dev/) or a build you’ve verified yourself.

### Recover progress from the old local GitHub edition

Your old save lives in the browser profile you used to play. Build the updated game using the steps below, then open it in that same profile using the original protocol, hostname and port. For example, if you used `localhost`, use `localhost` again. If you opened a local file directly, back it up first and put the newly built `dist/index.html` at the original file path. Local file storage varies by browser.

Once you see your old progress, create a cloud save or link your existing driver code. Then use the same code in the official game. The launcher in the root folder can’t read local saves from a different address.

## Build and run locally

The front end uses JavaScript and TypeScript. You’ll need Node.js (22.x from 22.18 onward, or 24.x), npm, Python 3 and a browser with WebGL 2 support. Run these commands from the root of the repository. The first dependency install needs an internet connection.

```sh
npm ci --ignore-scripts
npm run typecheck
npm test
npm run build
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open the [local game](http://127.0.0.1:8080/). The root `index.html` redirects to the official site. The game you just built is in `dist/index.html`. Use a loopback address or HTTPS. Update source builds manually.

Local builds share the official driver code service. Until you link a code, a local build saves progress only in your browser. You can still view the leaderboard online. Linking enables cloud sync and automatic submission of your nickname, online times and win totals. Other drivers can race against the fastest time-trial run as a ghost.

**Course versions matter.** Different layouts of HardSouth and HardNorth have separate time boards and leader ghosts. Career progress, cars, trophies and wins still carry over. To compete on the same boards as your friends, have everyone use the [official game](https://hot-hatch-racing.pages.dev/).

### Source layout

[`main.js`](main.js) starts the game. The interface, race flow and browser integrations use JavaScript. The following modules use TypeScript in strict mode and have [standalone tests](tests).

| Directory | Responsibility |
| --- | --- |
| [`src/driving`](src/driving) | Car variants, transmissions, torque distribution and drift boosts |
| [`src/track`](src/track) | Road sampling, widths, course versions and leaderboard identifiers |
| [`src/replay`](src/replay) | Ghost recording, encoding, decoding and playback interpolation |
| [`src/rendering`](src/rendering) | Frame pacing and dynamic resolution |

`npm run build` checks types before bundling with esbuild. Players’ browsers run the resulting JavaScript.

## Course data and licenses

The versions of HardSouth and HardNorth in this repository use open road and terrain data. Both files are also available under **Settings → About & Privacy** in the game.

- [Download XY data](route-xy.json) · [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)
- [Download heights](route-height.json) · DGM1, Rhineland-Palatinate, Germany · [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0)

See the [course data notices](CIRCUIT-NOTICES.txt) and the [Three.js license](THREE-LICENSE.txt) for full credits and terms. This repository contains the game front end. It excludes the private track editor, original drawings, backend services, deployment credentials and player saves.

The [MIT license](THREE-LICENSE.txt) applies to Three.js only. The creators have not granted an open-source license for the game’s original code, artwork or text. See [Licensing and attribution](DISCLAIMER.md#licensing-and-attribution).
