# SlopSieve · 筛掉 AI 垃圾

[![Release](https://img.shields.io/github/v/release/xiaoy-ovo/slopsieve?style=flat-square)](https://github.com/xiaoy-ovo/slopsieve/releases)
[![License](https://img.shields.io/github/license/xiaoy-ovo/slopsieve?color=c8f53f&style=flat-square)](LICENSE)
[![Telemetry](https://img.shields.io/badge/无遥测-e84b26?style=flat-square)](PRIVACY.md)

**把互联网，筛干净一点。** SlopSieve 是一个轻量、小白友好的浏览器扩展：隐藏 Google AI 摘要，屏蔽搜索结果里的 AI 垃圾网站，过滤 YouTube 上的 AI 内容农场。

[English](README.md) · [官网](https://xiaoyovo.top/slopsieve/) · [举报一个垃圾站点](https://github.com/xiaoy-ovo/slopsieve/issues/new?template=report-slop.yml)

> ⭐ **如果 SlopSieve 让你的搜索干净了一点，请给个 [star](https://github.com/xiaoy-ovo/slopsieve) —— 这能让下一个人看到它。**
> 分享：[V2EX](https://www.v2ex.com/new) · [X](https://twitter.com/intent/tweet?url=https%3A%2F%2Fxiaoyovo.top%2Fslopsieve%2F&text=Search%20is%20full%20of%20AI%20slop.%20So%20I%20made%20SlopSieve%3A%20a%20~70%20KB%20open-source%20extension%20that%20hides%20Google%20AI%20Overviews%2C%20blocks%20known%20AI%20content%20farms%20in%20search%2C%20and%20filters%20AI%20slop%20channels%20on%20YouTube.%20No%20account%2C%20no%20ads%2C%20no%20telemetry.)

![SlopSieve 效果](store/screenshots/01-search.png)

## 为什么还要再做一个小工具？

因为别的方案要么让你自己订阅规则列表，要么设置多到看不懂。SlopSieve 就一个开关、三件事：

1. **Google AI 摘要** —— 隐藏。
2. **搜索垃圾** —— 已知 AI 内容农场从搜索结果里消失。
3. **YouTube 垃圾** —— 名单里的 AI 频道从推荐、搜索、侧栏里消失。

无账号、无服务器、无广告、无遥测，也不做玄学的“AI 检测”。只有一个很小的扩展，和任何人都能查看的公开名单。

- **轻量**：压缩包约 70 KB，没有框架、没有统计 SDK。
- **简单**：装上、固定、完事。所有设置一页放得下。
- **透明**：每条名单规则都能看到来源和证据，每个名单保留自己的许可证。
- **可撤回**：隐藏的内容一键显示；站点和频道都能永久允许。

## 安装

### Chrome / Edge（开发者模式，30 秒）

> **国内下载慢？** 用加速镜像（第三方，可能失效；文件与 Release 相同，可用 SHA256 校验）：
> [Chrome/Edge 包](https://gh-proxy.com/https://github.com/xiaoy-ovo/slopsieve/releases/download/v1.0.0/slopsieve-1.0.0-chrome.zip) ·
> [Firefox 包](https://gh-proxy.com/https://github.com/xiaoy-ovo/slopsieve/releases/download/v1.0.0/slopsieve-1.0.0-firefox.zip) ·
> [备用镜像](https://ghproxy.net/https://github.com/xiaoy-ovo/slopsieve/releases/download/v1.0.0/slopsieve-1.0.0-chrome.zip)
> 也可以直接用仓库里的 `downloads/` 目录。

1. 在 [Releases](https://github.com/xiaoy-ovo/slopsieve/releases) 下载 `slopsieve-1.0.0-chrome.zip` 并解压。
2. 打开 `chrome://extensions`（或 `edge://extensions`），打开右上角的 **开发者模式**。
3. 点击 **加载已解压的扩展程序**，选择解压后包含 `manifest.json` 的文件夹。
4. 点击工具栏的拼图图标，把 **SlopSieve** 固定出来。

Chrome 应用商店 / Edge 加载项正在上架，审核通过后会在这里补链接。

### Firefox（临时加载）

1. 下载 `slopsieve-1.0.0-firefox.zip`。
2. 打开 `about:debugging#/runtime/this-firefox`。
3. 点击 **临时载入附加组件…**，选择该压缩包。

## 怎么用

- 打开 Google 搜索页，或 Bing、DuckDuckGo、Brave、Startpage、Ecosia、Qwant、Mojeek、Yandex、Kagi 的搜索结果页，或 YouTube。
- 隐藏了内容时，右下角会出现一张小卡片：**“筛子在这里隐藏了 4 项垃圾内容”**。点 **显示** 可全部恢复，点 **重新隐藏** 再藏起来。
- 点工具栏里的 SlopSieve 图标，可查看当前页面发生了什么、总开关、分项开关。
- 页面没被隐藏时，弹窗会告诉你这个站点是否在名单里，或显示页面上明确的 AI 披露措辞（只做提示，不判定）。
- 点 **设置** 管理名单、添加自定义规则、导出/导入设置、重置本地计数。

### 自己怎么测（2 分钟）

1. 打开 **设置 → 我的规则**，在“额外要在搜索中隐藏的站点”里填 `linuxsecurity.com`，保存。
2. 在 Google 搜索 `linux firewall` —— 该站点的结果消失，右下角出现计数卡片。点 **显示** 可以恢复。
3. 打开任意 YouTube 频道，点 SlopSieve 图标，点 **屏蔽此频道**。该频道的视频会被隐藏；刷新确认。
4. 在弹窗里关闭总开关 —— 所有内容立即恢复。

### 自动化测试

```bash
npm install
npm run check        # 类型检查 + 24 个单元测试 + 名单/语言校验 + 构建
npm run test:e2e     # 真实 Chrome：加载扩展，对搜索页 fixture 验证隐藏/显示并生成截图
npm run package      # 生成 dist/slopsieve-<version>-{chrome,firefox}.zip 和 SHA256SUMS.txt
```

## 名单

SlopSieve 自带一份小而精的社区名单 [`lists/community.json`](lists/community.json)，每条都带公开证据链接。更大的名单直接从维护者处获取，**不打包进扩展**：

| 名单 | 作用 | 默认 | 许可证 |
| --- | --- | --- | --- |
| SlopSieve Community | 人工审核的垃圾站点 | 开（内置） | GPL-3.0-only |
| [AI Content Farm Blocklist](https://github.com/alvi-se/ai-ublock-blacklist) | 搜索里的 AI 内容农场 | 开 | GPL-3.0-only |
| [AiSList](https://github.com/Override92/AiSList) | AI YouTube 频道（handle + ID） | 开 | CC BY-NC 4.0 |
| AiSList warnlist | 中等置信度的频道举报 | 关 | CC BY-NC 4.0 |

也可以按 URL 添加自己的名单，支持 uBlacklist、uBlock Origin 域名规则（`||domain^`）、AiSList 风格频道列表和 SlopSieve JSON。见 [docs/LISTS.md](docs/LISTS.md)。

允许规则永远优先。想自己屏蔽？在 **设置 → 我的规则** 里一行一条。

## 隐私

- 无统计、无遥测、无账号、无 SlopSieve 服务器。
- 不上传、不保存页面内容、URL、标题或搜索词。计数只保存每天的数字。
- 名单从 `raw.githubusercontent.com` / `cdn.jsdelivr.net` 下载；自定义名单需要你明确授权对应域名。
- 举报是 GitHub Issue，由你决定是否提交，不会自动发送。

完整说明：[PRIVACY.md](PRIVACY.md)。

## 参与贡献

最有价值的贡献是**有证据的名单条目**：使用 [举报表单](https://github.com/xiaoy-ovo/slopsieve/issues/new?template=report-slop.yml)，附上公开证据链接。我们倾向于用最小的范围解决问题：能用路径/账号就别封整个域名，能用频道 ID 就别用名字。

- [docs/LISTS.md](docs/LISTS.md) — 名单格式、收录标准、如何添加
- [CONTRIBUTING.md](CONTRIBUTING.md) — 代码、测试和评审规则
- [docs/LAUNCH.md](docs/LAUNCH.md) — 发布清单与文案
- [launch/zh.md](launch/zh.md) — 可直接复制的中文宣传文案（V2EX / 即刻 / 小红书 / 知乎 / B 站等）

## 帮忙让更多人看到

SlopSieve 没有广告，也没有推广预算。如果它帮你省下了翻垃圾结果的时间：

- ⭐ [给仓库一个 star](https://github.com/xiaoy-ovo/slopsieve) —— 下一个人就是通过它找到项目的。
- 🗣 分享：[V2EX](https://www.v2ex.com/new) · [X](https://twitter.com/intent/tweet?url=https%3A%2F%2Fxiaoyovo.top%2Fslopsieve%2F&text=Search%20is%20full%20of%20AI%20slop.%20So%20I%20made%20SlopSieve%3A%20a%20~70%20KB%20open-source%20extension%20that%20hides%20Google%20AI%20Overviews%2C%20blocks%20known%20AI%20content%20farms%20in%20search%2C%20and%20filters%20AI%20slop%20channels%20on%20YouTube.%20No%20account%2C%20no%20ads%2C%20no%20telemetry.) · [Hacker News](https://news.ycombinator.com/submitlink?u=https%3A%2F%2Fgithub.com%2Fxiaoy-ovo%2Fslopsieve&t=Show%20HN%3A%20SlopSieve%20%E2%80%93%20a%2070%20KB%20extension%20that%20hides%20AI%20Overviews%20and%20AI%20slop)
- 📝 [带证据举报一个垃圾站或频道](https://github.com/xiaoy-ovo/slopsieve/issues/new?template=report-slop.yml) —— 这是最有用的贡献。
- 🐛 [反馈页面失效或误伤](https://github.com/xiaoy-ovo/slopsieve/issues/new?template=bug.yml)。

## 开源协议

SlopSieve 代码采用 [MIT](LICENSE)。内置社区名单数据采用 GPL-3.0-only。运行时获取的第三方名单适用其各自的许可证（见上表）。
