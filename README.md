# 云屿工坊 · Skyloom

云屿工坊是一款浏览器方块沙盒游戏。探索无限群岛，采集材料、合成物品，或与同一局域网的好友一起建造。支持单人离线游玩和局域网生存、创造模式。

## 从源码运行

在仓库根目录执行以下命令。开发和测试使用 Node.js 25.2.1 与 npm 11。局域网免安装包需要 Windows x64、Windows PowerShell 和 x64 版 Node.js，安装目录中应包含官方的 `LICENSE` 文件。

```powershell
npm ci
npm test
npm run build
```

单人版可直接用支持 WebGL 2 的浏览器打开 `outputs/Skyloom-Survival.html`。单人进度保存在浏览器中。

## 和好友联机

首次开服或更新游戏时，先执行本地发布，再启动服务。

```powershell
npm run publish:local
npm start
```

- 本地发布会重新构建游戏，更新 `outputs/Skyloom-LAN/` 并生成免安装包 `outputs/Skyloom-LAN.zip`。发布命令不会自动开服。
- 房主也可解压免安装包，双击「启动联机.cmd」。服务使用端口 5188。
- 好友连入同一局域网后，可打开「房间地址.txt」里的链接，或扫描「生存邀请.png」「邀请好友.png」加入对应房间。
- 结束时请玩家先保存并返回主菜单，再执行 `npm stop` 或双击「关闭联机.cmd」。

世界和背包保存在房主电脑的「存档」文件夹中。更新和备份前请先停服。备份时复制整个存档目录，使用源码启动时该目录位于 `outputs/Skyloom-LAN/存档/`。存档和房间邀请信息不会随源码或免安装包分发。

## 项目结构

| 目录 | 用途 |
| --- | --- |
| `app/`、`public/` | 游戏客户端、世界生成、合成与生存规则、静态资源 |
| `release/system/` | 局域网服务端源码。构建时同步共享规则和网页，发布时复制 Node.js 及其许可证 |
| `release/` | Windows 启停脚本、[联机说明](release/联机说明.txt) 和 [生存指南](release/生存指南.txt) |
| `scripts/` | 构建与本地发布脚本 |
| `checks/` | 地图、生存、合成和多人同步测试。默认测试使用独立数据，无需开服 |
| `outputs/` | 本地生成的单人网页、联机版本和压缩包 |
