# 尾巴咖啡车模拟经营

从冬天筹备第一辆咖啡车开始，排搭子、选菜单、接住每周的突发事件，经营 44 周后翻开年鉴。

## 在本机玩

直接在浏览器打开 [index.html](index.html)。这份文件内嵌画面、声音和游戏逻辑，离线也能玩。开发时可以在仓库根目录运行以下命令。

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

- [网页版](http://127.0.0.1:8080/) 支持触摸、鼠标和键盘。
- [Canvas 预览](http://127.0.0.1:8080/?dycanvas=1) 用于检查画布交互。平台遮挡、推荐页翻页和详情页手势需用抖音小站模拟器检查。

存档随浏览器和站点区分。续玩时请保持同一个地址和端口。无痕模式或清空站点数据可能丢失进度。

## 源码和构建

只在 `index.html` 修改游戏本体。构建需要 Python 3 和 Node.js。网页和 Toy 包可以单独构建，抖音包还需要抖音小站官方 CLI 1.3.1 和 SDK 3.0.0。构建脚本只生成本地文件。

| 命令 | 产物 | 检查内容 |
| --- | --- | --- |
| `python3 build.py web` | `weiba-sim-doubridge.zip` | 单一入口与源码相同 |
| `python3 build.py douyin` | `weiba-sim-douyin.zip` | 完整的推荐与详情入口、字体及 11 个文件，通过官方校验 |
| `python3 build.py toy` | `weiba-sim-bilibili.zip` | Toy 存档和排行榜适配、单入口及 15 项检查 |
| `python3 build.py` | 三个包 | 顺次构建以上版本 |

`douyin/` 保存官方 H5 基础导出缺少的分包、字体和配置。升级官方 CLI 前，应重新验证详情入口和运行时兼容性。不要用基础导出包覆盖完整包。字体授权见 [OFL](douyin/fonts/OFL-NotoSansSC.txt)。Toy 的 SDK、云存档和榜单适配在 `bilibili-src/`。平台身份、登录状态、草稿回执、生成的 ZIP、历史迭代和测试截图留在本地。

## 回归验证

使用 Node.js 20 或更新版本、pnpm 10 和 Playwright。首次使用需安装浏览器。

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium webkit
pnpm test
```

测试使用隔离浏览器和固定随机序列。全年路线逐周对比网页和 Canvas 的选择、收据、账本、奖励和结局。其余用例覆盖连点、存储不可写、长按回车、开包后图鉴翻页和转屏。检查数据在 `checks/`，截图在 `shots/`。

构建抖音版后可分别查看两种入口。

```sh
douyin-interact-bridge-cli preview weiba-sim-douyin.zip --scene feed
douyin-interact-bridge-cli preview weiba-sim-douyin.zip --scene detail
```

模拟器与浏览器检查无法确认手机实际帧率、中文字形和真实账号的跨设备存档。构建与测试不会上传作品或部署服务。
