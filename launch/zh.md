# SlopSieve 中文发布会话文案

所有文案都可以直接复制。链接：

- 仓库：https://github.com/xiaoy-ovo/slopsieve
- 官网：https://xiaoyovo.top/slopsieve/
- 下载：https://github.com/xiaoy-ovo/slopsieve/releases/latest
- 中文 README：https://github.com/xiaoy-ovo/slopsieve/blob/main/README.zh-CN.md

发之前记住三条底线：**不要刷量、不要伪装成用户自荐、不要声称“能屏蔽所有 AI”**。说“尽力而为、名单公开、可恢复”反而更容易获得信任。

---

## V2EX（节点：分享创造）

**标题**：做了个 70KB 的开源扩展，专治 Google AI 摘要和搜索里的 AI 垃圾站

**正文**：

受够了搜索结果里千篇一律的 AI 教程、SEO 农场站，就做了个轻量浏览器扩展：**SlopSieve**。

一个开关，三件事：

- 隐藏 Google 搜索里的 AI 摘要（AI Overviews）
- 在 Google / Bing / DuckDuckGo / Brave / Startpage / Ecosia / Qwant / Mojeek / Yandex / Kagi 的结果页里，隐藏名单中的 AI 垃圾站点
- 在 YouTube 隐藏名单里的 AI 农场频道，以及 Shorts 货架（可选）

几点设计取舍：

- **不做 AI 检测器**。名单命中是人的决定，每条社区条目都带公开证据链接。
- **允许规则永远优先**。被误伤就点“允许此站点/此频道”，隐藏的东西点“显示”一键恢复。
- **不拦直接访问**。只在搜索结果和 YouTube 里隐藏，不会阻止你打开某个网站。
- **名单透明**。自带的社区名单很小，每条有证据；更大的 AI Content Farm Blocklist、AiSList 直接从原作者处拉取，不打包进仓库，各自保留许可证。
- **轻量**：约 70KB 压缩包，没有框架、没有统计 SDK、没有账号、没有服务器、没有广告、没有遥测。MIT 开源，中英双语。

安装（Chrome / Edge，开发者模式加载，约 30 秒）：

1. 在 [Releases](https://github.com/xiaoy-ovo/slopsieve/releases/latest) 下载 `slopsieve-1.0.0-chrome.zip` 并解压
2. 打开 `chrome://extensions`（或 `edge://extensions`），打开“开发者模式”
3. 点击“加载已解压的扩展程序”，选择解压后的文件夹

现在已通过 24 个单元测试和真实 Chromium 上的搜索页 E2E（AI 摘要 + 2 个垃圾站点被隐藏，2 个正常结果保留，显示/重新隐藏正常）。需要说明的是：隐藏靠 DOM 选择器，搜素引擎改版可能失效；它不是“AI 检测器”，也不保证 100% 命中。遇到失效或误伤，欢迎在 issue 里反馈，我尽快修。

官网（含可点的演示）：https://xiaoyovo.top/slopsieve/
仓库：https://github.com/xiaoy-ovo/slopsieve
名单贡献指南：https://github.com/xiaoy-ovo/slopsieve/blob/main/docs/LISTS.md

如果你也觉得搜索结果该干净一点，欢迎试用、提 issue，或者给个 star 让更多人看到。

---

## 即刻

分享一个自己做的开源小工具，叫 **SlopSieve**（筛子）。

一个开关、三件事：隐藏 Google AI 摘要；把 10 个搜索引擎结果里名单中的 AI 垃圾站筛掉；过滤 YouTube 上名单里的 AI 农场频道（Shorts 也能顺手隐藏）。

特别较真的点：
- 无账号、无广告、无遥测、无服务器，约 70KB
- 名单公开，每条有证据；不做“AI 检测”黑盒
- 误伤就点允许，隐藏内容一键显示

下载：https://github.com/xiaoy-ovo/slopsieve/releases/latest
官网：https://xiaoyovo.top/slopsieve/

---

## 小红书（标题 ≤ 20 字）

**标题**：搜索变干净了！开源小扩展

**正文**：

最近被搜索结果里的 AI 教程和垃圾站烦到，干脆自己写了个浏览器扩展，叫 SlopSieve 🌾

它只做三件事：
1️⃣ 隐藏 Google 的 AI 摘要
2️⃣ 屏蔽搜索结果里的 AI 垃圾站（支持 10 个搜索引擎）
3️⃣ 过滤 YouTube 上的 AI 农场频道

为什么喜欢它：
· 只有 70KB，很轻
· 无广告、无账号、无遥测、开源
· 名单公开，每条有证据
· 误伤可以“允许”，过滤内容一键恢复
· 中英双语

Chrome / Edge 都能装，开发者模式加载一下就行（详细步骤在仓库 README）。
不是自动检测 AI 哦，是公开名单 + 人工判断，不会乱屏蔽。

链接在评论区👇
#浏览器扩展 #开源 #AI工具 #效率工具 #Chrome插件 #去广告 #科技生活

---

## 知乎（想法 / 回答）

**标题**：如何让搜索结果少一点 AI 垃圾？

**正文**：

分享一个自己做的开源方案：**SlopSieve**。

它不是“AI 检测器”，也解决不了平台本身的内容质量。它做的是很具体的事：在 Google 搜索页隐藏 AI 摘要；在 10 个搜索引擎的结果页隐藏人工审核名单里的 AI 内容农场；在 YouTube 隐藏名单里的 AI 农场频道和 Shorts 货架。

我更在意的是机制透明：名单每条带证据；允许规则永远优先；隐藏内容一键恢复；不阻止直接访问网站；无账号无遥测，MIT 开源。

技术上它是 DOM 隐藏而非官方 API，所以搜索引擎改版时需要维护——这一点我不打算包装成“永久有效”。目前的自动化验证是 24 个单元测试 + Chromium 搜索页 fixture E2E。

开源地址：https://github.com/xiaoy-ovo/slopsieve

---

## B 站动态 / 酷安

做了个很轻的开源浏览器扩展 SlopSieve（约 70KB）：一键隐藏 Google AI 摘要，屏蔽 10 个搜索引擎里的 AI 垃圾站，过滤 YouTube 的 AI 农场频道和 Shorts。无账号无广告无遥测，名单公开、可一键恢复。Chrome/Edge 可用。
GitHub：https://github.com/xiaoy-ovo/slopsieve
演示：https://xiaoyovo.top/slopsieve/

---

## 少数派 Matrix（长文投稿）

**标题**：受够 AI 垃圾内容后，我写了一个 70KB 的开源浏览器扩展

**正文结构**：问题（搜索结果被内容农场占据 + AI 摘要挤压真实页面） → 我的做法（四个开关 + 10 个搜索引擎 + YouTube） → 设计取舍（不做检测器、名单透明、最小范围、允许优先、不拦直访） → 隐私（无账号/无遥测/本地计数） → 技术实现与局限（DOM 隐藏、选择器维护成本、测试边界） → 如何参与（举报带证据、贡献名单、修选择器）。

完整版可直接基于 `docs/LAUNCH.md` 和 `README.zh-CN.md` 扩写，避免写成“吹爆贴”。

---

## 发布节奏建议（按 ROI 排序，第一天只做这三件）

1. **V2EX 分享创造**：中文用户最匹配，反馈快。
2. **即刻 / 小红书**：配图用 `store/screenshots/01-search.png`；小红书用“搜索秒变干净”的对比图。
3. **Hacker News Show HN**（英文，见 [en.md](en.md)）：流量最大但也最挑剔，务必诚实说明“不是 AI 检测器、DOM 方案、目前只在 Chromium fixture 上验证”。

之后：Reddit（r/browsers、r/chrome、r/InternetIsBeautiful）、少数派、Product Hunt、X。

**注意**：不要在多个群重复刷同样的话；每个社区先看版规；回复比发帖重要，第一小时内的每条评论都认真回。
