# 竞速小钢炮 · Hot Hatch Racing

<p align="center">
  <a href="https://hot-hatch-racing.pages.dev/"><img src="./play-now.svg" width="380" alt="立即开玩 · Play Now"></a>
</p>

<p align="center">
  <a href="https://hot-hatch-racing.pages.dev/"><strong>打开网页版 · Play in your browser</strong></a><br>
  电脑和手机均可直接游玩，无需下载安装。<br>
  Play on desktop or mobile. No installation required.
</p>

下载 ZIP 后解压，双击根目录的 `index.html`，或直接点上方按钮。两者都会打开同一个正式网页。换手机、电脑或浏览器时，用同一个车手码继续玩。

After extracting the ZIP, open `index.html` or use the Play Now button. Both open the official game. Use the same private driver code to continue on another device.

[免责声明与下架承诺](DISCLAIMER.md) · [Disclaimer and takedown policy](DISCLAIMER.md#disclaimer-and-notice-to-rights-holders) · [隐私说明 / Privacy](PRIVACY.md)

## 同步进度

1. 在进度最多的设备上打开「设置 → 车手码」。已有云存档的玩家选择「查看车手码」。第一次使用则选择「创建云存档」，私下保存完整车手码并确认开启。
2. 在另一台设备上打开「设置 → 车手码 → 已有车手码」，输入同一个私密车手码，点「核对进度」。
3. 两边都有进度时选「合并并同步」。首次合并保留较高的累计数、双方的奖杯和同一赛道版本的最快计时，昵称和车漆沿用云端。「仅恢复云端」会替换本机进度。
4. 换设备前回主菜单，确认已同步。离线时可继续玩已加载的游戏，联网后同步进度。离线计时不会补交世界榜。

**车手码等同于存档钥匙。** 请勿将它贴到 Issues、截图、昵称或网址中。只在[正式网页](https://hot-hatch-racing.pages.dev/)或自己核验过的构建中输入。

### 玩过旧 GitHub 本机版

旧进度只在当时使用的浏览器和地址里。请用下面的步骤更新本地构建，再用原来的浏览器、协议、主机名和端口打开。曾直接打开文件的玩家要保留原文件路径，并先备份旧文件。看到原来的进度后，创建云存档或连接已有车手码，再到正式网页接入同一码。单独打开根目录启动页不会读取另一个地址的旧存档。

## 从源码运行

用 Node.js 22 或 24、npm 和 Python 3 构建。根目录的 `index.html` 打开正式站点，构建生成的 `dist/index.html` 直接运行仓库中的游戏。

```sh
npm ci --ignore-scripts
npm run build
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

打开 [本地游戏](http://127.0.0.1:8080/)。本地构建可使用正式车手码。未连接时，比赛进度只保存在浏览器，联网榜单可供查看。连接后会同步云存档，自动提交昵称、联网计时和胜场，计时榜首轨迹可公开跟跑。请使用本机回环地址或 HTTPS。自行构建的版本需要手动更新。

努南、努北使用开放数据重建。不同路线版本的计时榜和影子各自独立，生涯、车库、奖杯和胜场沿用同一套进度。网页与下载版路线版本不同时，想挑战同一个榜单请从上方按钮进入正式网页。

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

## 路线与许可

努南、努北以 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 的道路重建。[平面数据](route-xy.json)按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。[高程](route-height.json)单独使用德国官方 DGM1。详见[数据说明](CIRCUIT-NOTICES.txt)。设置中的「关于与隐私」也提供两个数据文件的下载。

仓库提供游戏前端。创作画板、原始图纸、服务端、部署权限和玩家存档均不包含在内。

## English

**Continue a save.** Open Settings → Driver Code on the device with the most progress. Create a cloud save and keep the private code safe, or view your existing code. On the other device, enter that code, review both saves and choose Merge to keep progress from both. Wait for sync at the main menu before switching devices. Never post your code publicly.

**Previous local players.** Rebuild using the commands above. Reopen the exact same browser profile and address, including the original port or file path. Link or create your cloud save there before switching to the official web game. The launcher cannot read a different site's local storage.

**Source builds.** The built game in `dist/` shares the official save service. Unlinked progress stays local. Linking enables automatic online race-win and time-trial submissions with your nickname. Leader ghosts can be public. Different track revisions have separate time boards and ghosts. For the current live circuits and automatic updates, use Play Now. Run your own build on localhost or HTTPS and only enter private codes in trusted copies.
