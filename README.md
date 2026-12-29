# 竞速小钢炮 · Hot Hatch Racing

<p align="center">
  <a href="https://hot-hatch-racing.pages.dev/"><img src="./play-now.svg" width="380" alt="立即开玩 · Play Now"></a>
</p>

<p align="center">
  <a href="https://hot-hatch-racing.pages.dev/"><strong>打开网页版 · Play in your browser</strong></a><br>
  电脑和手机均可直接游玩，无需下载安装。<br>
  Play on desktop or mobile. No installation required.
</p>

网页版支持车手码、世界排名和榜首影子。下方源码为独立本机版，进度保存在当前浏览器。

The web game supports driver codes, leaderboards and leader ghosts. The local edition in this repository saves progress separately in your browser.

[免责声明与下架承诺](DISCLAIMER.md) · [Disclaimer and takedown policy](DISCLAIMER.md#disclaimer-and-notice-to-rights-holders) · [隐私说明 / Privacy](PRIVACY.md)

## 本机版 · Local edition

V12.0 本机版。浏览器里的第三人称赛车游戏，支持键盘、双拇指触控和中英文界面。可以和七名电脑车手同场比赛，也可以单人计时，在 400 米直道上练习换挡。

## 在本机运行

使用 Node.js 22 或 24、npm 和支持 WebGL 2 的浏览器。下面的静态服务命令还需要 Python 3。首次安装要联网下载依赖，构建完成后游戏可以在本机离线运行。

```sh
npm ci --ignore-scripts
npm run build
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

在浏览器打开 [本机游戏](http://127.0.0.1:8080/)。尽量沿用同一浏览器、地址和端口，方便找回本机进度。

## 开车

| 动作 | 键盘 |
| --- | --- |
| 转向 | ← / → |
| 油门 | ↑ |
| 脚刹、停车后倒车 | ↓ 或 S |
| 手刹 | 空格 |
| 氮气 | W |
| 手动降挡、升挡 | A / D |
| 复位 | R |

手机自动给油，可在「设置 → 画面与操作」中选左手转向或双侧转向。进入「设置」后选择 English 即可切换语言。

## 本机版的范围

努南、努北以 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 的道路重建。[平面数据](route-xy.json)按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。[高程](route-height.json)单独使用德国官方 DGM1。详见[数据说明](CIRCUIT-NOTICES.txt)。设置中的「关于与隐私」也提供两个数据文件的下载。

进度保存在当前浏览器。本版没有车手码同步、联网排名、榜首影子或在线更新。比赛与计时使用本地数据，不需要账号。只包含游戏运行所需的路线，未附带创作画板、服务器或桌面安装包。

[隐私说明](PRIVACY.md) · [独立创作与权利说明](DISCLAIMER.md) · [Three.js 许可](THREE-LICENSE.txt) · [路线来源与许可](CIRCUIT-NOTICES.txt)

## English

This local edition includes eight-car races against AI, solo time trials and a 400 m shift drill. Run the commands above, open the local address, then select **设置 → English**. Use the arrow keys to drive, Space for the handbrake, W for nitro, A / D to shift down or up, and R to reset. Touch controls use automatic throttle. Saves stay in this browser. Online services are not included.
