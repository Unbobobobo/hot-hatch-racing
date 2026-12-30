# 竞速小钢炮 · Hot Hatch Racing

**简体中文** | [English](README.en.md)

<p align="center">
  <a href="https://hot-hatch-racing.pages.dev/"><img src="./play-now.svg" width="380" alt="立即开玩 · Play Now"></a>
</p>

<p align="center">
  <a href="https://hot-hatch-racing.pages.dev/"><strong>打开网页版</strong></a><br>
  电脑和手机均可直接游玩，无需安装。
</p>

在八人赛里和七名 AI 车手同场竞速，或在单人计时中挑战赛道榜首的影子。想练手动挡，可以先跑 400 米换挡练习。

下载了 GitHub ZIP？解压后双击根目录的 `index.html`，就能打开与上方按钮相同的正式网页。换电脑、手机或浏览器时，用同一个车手码继续玩。

[隐私说明](PRIVACY.md) · [免责声明与下架承诺](DISCLAIMER.md)

## 驾驶操作

| 动作 | 键盘 |
| --- | --- |
| 左转、右转 | ← / → |
| 油门 | ↑ |
| 脚刹 | ↓ 或 S |
| 倒车 | 停车后松开油门，按住 ↓。换挡练习中不可倒车 |
| 手刹 | 空格 |
| 氮气 | W |
| 手动降挡、升挡 | A / D |
| 复位 | R |
| 暂停、继续 | P 或 Esc |

手机自动给油。在**设置 → 画面与操作**中选择**左手转向**或**双侧转向**。要切换语言，打开主菜单右上角的设置，选择**中文**或 **English**。

## 同步进度

1. 在进度最多的设备上打开**设置 → 车手码**。已有云存档就选**查看车手码**。首次使用则选**创建云存档**，私下保存完整车手码后点**已保存，开启同步**。
2. 在另一台设备上打开**设置 → 车手码 → 已有车手码**，输入同一串私密车手码，点**核对进度**。
3. 两边都有进度时，核对后选**合并并同步**。首次合并取各项累计数中的较高值，保留双方的奖杯和同一赛道版本的最快计时。昵称和车漆沿用云端。选择**仅恢复云端**会用云端进度替换本机进度。两种操作都会先备份本机存档。
4. 换设备前回到主菜单，确认状态为**已同步**。也可以在车手码页面点**立即同步**。断网后可以继续玩已加载的游戏，恢复联网后会同步进度。离线计时不会补交世界排名。

**任何拿到车手码的人都能读取和修改你的存档。** 请勿将它放进公开的 Issues、截图、昵称或网址中。只在[正式网页](https://hot-hatch-racing.pages.dev/)或自己核验过的构建中输入。

### 找回旧 GitHub 本机版的进度

旧存档保存在原浏览器的本地存储中。先按下方步骤构建新版，再用原来的浏览器用户配置、协议、主机名和端口打开。例如，原来使用 `localhost`，这次也请用 `localhost`。如果原来直接打开本地文件，先备份旧文件，再将新版构建出的 `dist/index.html` 放到原文件路径。不同浏览器对本地文件存储的处理可能不同。

看到旧进度后，创建云存档或连接已有车手码。再到正式网页接入同一码。根目录的启动页无法直接读取其他地址的本地存档。

## 从源码运行

游戏前端使用 JavaScript 和 TypeScript。请准备 Node.js（22.x 系列从 22.18 起，或 24.x）、npm、Python 3 和支持 WebGL 2 的浏览器。在仓库根目录运行以下命令。首次安装依赖需要联网。

```sh
npm ci --ignore-scripts
npm run typecheck
npm test
npm run build
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

打开[本地游戏](http://127.0.0.1:8080/)。根目录的 `index.html` 会跳转到正式网页，`dist/index.html` 才是刚刚构建的游戏。请用本机回环地址或 HTTPS。自行构建的版本需要手动更新。

本地构建和正式网页共用车手码服务。未连接车手码的本地构建只在浏览器中保存进度，仍可联网查看榜单。连接后会同步云存档，自动提交昵称、联网计时和累计胜场。计时榜首的行驶轨迹可作为影子供其他车手跟跑。

**赛道版本会影响排名。** 努南、努北的不同路线版本分别记录计时和榜首影子。生涯、车库、奖杯和胜场仍然互通。想和朋友挑战同一版本的榜单，建议都从[正式网页](https://hot-hatch-racing.pages.dev/)进入。

### 源码结构

[`main.js`](main.js) 负责启动游戏。界面、比赛流程和浏览器接口沿用 JavaScript。以下核心模块使用严格模式 TypeScript，可单独运行[测试](tests)。

| 目录 | 职责 |
| --- | --- |
| [`src/driving`](src/driving) | 车型与升级档位、变速箱、驱动力分配和漂移小喷 |
| [`src/track`](src/track) | 路面采样、道路宽度、赛道版本和排行榜标识 |
| [`src/replay`](src/replay) | 影子录制、编码、解码和回放插值 |
| [`src/rendering`](src/rendering) | 帧率控制和动态分辨率 |

`npm run build` 会先检查类型，再用 esbuild 打包。玩家的浏览器只需运行生成的 JavaScript。

## 路线与许可

本仓库中的努南和努北使用开放道路和地形数据重建。下列两个文件也可以在游戏的**设置 → 关于与隐私**中下载。

- [下载平面数据](route-xy.json) · [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)
- [下载高程数据](route-height.json) · 德国莱茵兰－普法尔茨州 DGM1 · [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0)

完整署名和处理方式请见[路线来源与许可](CIRCUIT-NOTICES.txt)及 [Three.js 许可](THREE-LICENSE.txt)。本仓库提供游戏前端，不含私人赛道画板、原始图纸、服务端、部署凭据或玩家存档。

**许可范围**　[MIT 许可](THREE-LICENSE.txt)仅适用于 Three.js。游戏作者自有的代码、美术和文字未授予开源许可。详见[许可与署名](DISCLAIMER.md#许可与署名)。
