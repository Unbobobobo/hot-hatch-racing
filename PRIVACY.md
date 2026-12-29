# 隐私与车手码

仓库根目录的启动页会打开 [正式游戏](https://hot-hatch-racing.pages.dev/)，不读取本机版进度，也不会在网址里传送车手码。正式网页在联网完赛时可自动提交计时与胜场，开启云存档需玩家主动操作。

自行构建的游戏将偏好、昵称、车辆、涂装、成就和成绩保存在当前浏览器。浏览器、站点或端口变化会影响本地存档访问。未连接车手码时，构建版不自动上传成绩或生涯进度。查看排行榜、选择榜首影子时会向正式服务请求数据。服务可使用设备或车手码派生的标识来识别本人排名。

连接或创建车手码后，云存档在本机加密后同步，私密车手码保存在绑定设备的浏览器中。持有码的人可以访问或修改存档。请勿在公共设备上保留绑定，切勿将码上传到 GitHub、公开问题或日志中。断开设备会保留本机进度和云端副本。删除云存档不会删除本机进度和独立保存的公开排名。

绑定后的联网计时、累计胜场和昵称会提交至正式服务。榜单展示昵称、车型、挡位、计时或分难度胜场。计时第一名的车辆轨迹可作为影子供其他玩家跟跑。请勿在昵称中填写个人联系方式。服务在接收请求时会获得通常的网络信息，如 IP 地址。安装依赖时 npm 也会访问软件包仓库。

## Privacy and driver codes

The root launcher opens the [official game](https://hot-hatch-racing.pages.dev/). It does not read local-build saves or pass a code in the URL. The official game may automatically submit online times and wins. Cloud saves are opt-in.

A source build stores preferences, nickname, career and results in this browser. Until linked, it does not automatically submit progress or scores. Viewing a leaderboard or loading a ghost requests data from the official service. A device or code-derived identifier can be used to identify your rank.

After linking, cloud saves are encrypted locally before syncing. The private code is kept in the linked browser and gives access to the save. Keep it out of screenshots, URLs, public issues and logs. Disconnecting preserves local and cloud progress. Deleting a cloud save does not remove local data or separately stored public leaderboard records.

Linked builds submit online times, win totals and nicknames. Public results may show your nickname, car, transmission, time or wins by difficulty. The fastest time-trial run may be shared as a ghost. Servers receive ordinary network request information such as IP addresses. Installing dependencies also contacts the package registry.
