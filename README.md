# 竞速小钢炮 · Hot Hatch Racing

<p align="center">
  <a href="https://hot-hatch-racing.pages.dev/"><img src="./play-now.svg" width="380" alt="立即开玩 · Play Now"></a>
</p>

<p align="center">
  <a href="https://hot-hatch-racing.pages.dev/"><strong>打开网页版 · Play in your browser</strong></a><br>
  电脑和手机均可直接游玩，无需下载安装。<br>
  Play on desktop or mobile. No installation required.
</p>

网页端支持车手码、云存档、世界排名和榜首影子。下载仓库后打开根目录的 index.html，也会进入同一个正式网页，不会创建分离存档。

The web game supports driver codes, cloud saves, leaderboards and leader ghosts. Open the root index.html after downloading this repository to enter the same official web game. It does not create a separate save system.

[免责声明与下架承诺](DISCLAIMER.md) · [Disclaimer and takedown policy](DISCLAIMER.md#disclaimer-and-notice-to-rights-holders) · [隐私说明 / Privacy](PRIVACY.md)

## 源码与统一网页 · Source and shared web game

本仓库保存可审阅的前端源码。游戏游玩入口统一为 [正式网页版](https://hot-hatch-racing.pages.dev/)。根目录的 index.html 是同一网页的启动器。

This repository contains reviewable front-end source. The playable entry is the [official web game](https://hot-hatch-racing.pages.dev/). The root index.html launches that same game.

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

## 源码范围

源码仓库不附带创作画板、服务器或桌面安装包。根目录启动器进入正式网页，使用统一的车手码、云存档、世界排名和榜首影子。

## Source scope

The repository does not include the private track editor, server code or desktop installers. The root launcher opens the official web game with the shared driver-code, cloud-save, leaderboard and leader-ghost services.

努南、努北以 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 的道路重建。[平面数据](route-xy.json)按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。[高程](route-height.json)单独使用德国官方 DGM1。详见[数据说明](CIRCUIT-NOTICES.txt)。设置中的「关于与隐私」也提供两个数据文件的下载。

源码构建文件仅供审阅和本地验证，正式游玩请使用统一网页版。

[隐私说明](PRIVACY.md) · [独立创作与权利说明](DISCLAIMER.md) · [Three.js 许可](THREE-LICENSE.txt) · [路线来源与许可](CIRCUIT-NOTICES.txt)

## English

The official web game includes eight-car races against AI, solo time trials and a 400 m shift drill. Open the root index.html or the web link above. Driver codes, cloud saves, leaderboards and leader ghosts use the shared web service.
