<div align='center'>

# MyLoonPlugins

**个人自用的 [Loon](https://loon.com.cn) 插件集合**

[![Loon](https://img.shields.io/badge/Loon-3.5.1%28983%29%2B-1f6feb?style=flat-square)](https://loon.com.cn)
![Plugins](https://img.shields.io/badge/Plugins-5-2ea44f?style=flat-square)
![Rules](https://img.shields.io/badge/Rules-117-8957e5?style=flat-square)
![Tests](https://img.shields.io/badge/Tests-604%20passed-2ea44f?style=flat-square)

[插件](#插件) · [安装](#安装) · [插件说明](#插件说明) · [开发与测试](#开发与测试) · [约定](#约定)

</div>

---

5 个插件 + 1 份 Muse 分流规则，全部平铺在根目录，脚本只引用本仓库 raw 地址。

> **非官方作品**：仅覆盖实测可见的广告位与入口，客户端改版后可能失效。

## 插件

| 插件 | 作用 | 构成 | 安装 |
| :---: | --- | :---: | --- |
| <img src='https://raw.githubusercontent.com/GameSlave/MyLoonPlugins/main/weibo_icon.png' width='32'><br>**微博**<br>`weibo_forward_clean.lpx` | 去广告、清会员标识、清 AI 入口与红点，保留认证 V 与图片 | 36 条规则<br>7 项开关 | [一键安装](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Fweibo_forward_clean.lpx)<br>[Raw](https://raw.githubusercontent.com/GameSlave/MyLoonPlugins/main/weibo_forward_clean.lpx) |
| <img src='https://raw.githubusercontent.com/GameSlave/MyLoonPlugins/main/lofter_icon.png' width='32'><br>**LOFTER**<br>`lofter_ads.lpx` | 去开屏与信息流广告，精简「我的」页，修书城刷新报错 | 11 条规则 | [一键安装](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Flofter_ads.lpx)<br>[Raw](https://raw.githubusercontent.com/GameSlave/MyLoonPlugins/main/lofter_ads.lpx) |
| <img src='https://raw.githubusercontent.com/GameSlave/MyLoonPlugins/main/fuck_ads_icon.png' width='32'><br>**FUCK Ads**<br>`fengchao_ads.lpx` | 丰巢 + 顺丰速运+ + 人人追剧，外加三个小插件合并 | 20 条规则 | [一键安装](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Ffengchao_ads.lpx)<br>[Raw](https://raw.githubusercontent.com/GameSlave/MyLoonPlugins/main/fengchao_ads.lpx) |
| <img src='https://raw.githubusercontent.com/buyikun/myown/main/icon/NetEase_Music.png' width='32'><br>**网易云音乐**<br>`wyy.lpx` | 去广告，自定义底部／顶部 Tab 与首页卡片 | 22 条规则<br>27 项参数 | [一键安装](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Fwyy.lpx)<br>[Raw](https://raw.githubusercontent.com/GameSlave/MyLoonPlugins/main/wyy.lpx) |
| <img src='https://raw.githubusercontent.com/GameSlave/MyLoonPlugins/main/telegram_nagram_icon.png' width='32'><br>**Telegram 重定向**<br>`telegram_to_nagram.lpx` | 把 `t.me` 链接 302 到 `nagram://` 深链 | 24 条规则 | [一键安装](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Ftelegram_to_nagram.lpx)<br>[Raw](https://raw.githubusercontent.com/GameSlave/MyLoonPlugins/main/telegram_to_nagram.lpx) |
| **Muse 分流**<br>`muse_proxy.lpx` | 专用域名固定走代理策略 | 4 条规则 | 手动导入 raw<br>或 `muse_proxy.list` |

## 安装

1. 点「一键安装」（`nsloon.com/openloon/import?plugin=<raw>`）唤起 Loon；未响应时把 Raw 地址粘到 配置 → 插件 → `+` → 从 URL 安装，或在 Safari 地址栏直接开 `loon://import?plugin=<raw>`。
2. 导入后点一次「更新」，避开 raw 缓存。
3. 确认 MITM 开启并信任证书，各插件 hostname 见自身 `[MITM]` 段。
4. 杀掉 App 冷启动；无效果先看 Loon 日志是否命中，多半是 MITM 未生效。

> 微博需 Loon `3.5.1(983)`+，其余插件 `3.5.1(978)`+。

## 插件说明

### 微博

36 条规则（域名拦截 29 + 放行 1 + 请求改写 3 + 脚本 3），7 项开关默认全开，关闭即恢复原样：`badge` `ai` `listen` `guess` `reward` `unread` `video`。

- **广告**：开屏、信息流、评论、转发、详情、超话、搜索、视频、消息页，追踪字段一并清掉。
- **会员标识**：窄口径删 `mbtype`／`svip`／`badge*` 等；`level`／`tag`／`icon`／`credit` 不动，`verified_*` 保留（缺了红 V 会降黄 V）。
- **AI 入口**：「问智搜」浮标、猜你想搜、听微博、真爱粉徽章，以及发现页搜索框。
- **红点与视频**：营销红点归零、真实未读保留；视频页频道只留「推荐」，识别不到时整页不动。

主脚本 **v36**，回滚把 lpx 中 `v36` 改为 `v35`；`rucu6_weibo.js` 为上游镜像。

### LOFTER

11 条规则（域名拦截 2 + 脚本 9，共 8 个脚本）。

- **开屏**：`madr_conf` 摘 75 个 STARTUP 广告位 + 拉取接口置空；只拦接口挡不住穿山甲。
- **信息流**：`madrs` 系接口返回无填充。
- **入口**：摘首页「破次元」频道、`pveEntry` 悬浮位、纸片人开屏视频；「我的」页 19 个入口精简为 5 个，白名单零命中时熔断放行。
- **书城**：页面层隐藏「精选专区会员」卡；请求侧合成 `bookStoreRank.json` 响应，修掉刷新弹「网络错误」。

边界：精选专区按文案定位，官方改文案需改脚本常量；首页关注／推荐时间线未覆盖。

### FUCK Ads

20 条规则（域名拦截 4 + 请求改写 13 + 脚本 3）：丰巢（激进版）+ 顺丰速运+ + 人人追剧，外加 Google 搜索重定向、美图秀秀与 Pinterest 去广告。

- **丰巢**：拦广告域名、弹窗、首页与个人中心营销模块、购物接口；取件寄件、订单、金刚区入口保留。
- **顺丰速运+**：拦信息流广告与会员营销接口；寄件查件、订单、登录不拦。
- **人人追剧**：解锁会员，脚本原样镜像自上游。
- 每个子模块均独立，可单独删规则；激进版整块移除营销模块，个别页面可能留白，报错关插件即恢复。

### 网易云音乐

22 条规则（域名拦截 4 + 请求改写 8 + 脚本 10）+ 27 项参数，源自 Yu9191。

- **广告**：素材域名 REJECT、广告与推广接口返回空响应、评论区与红点按 tag 裁剪。
- **界面**：底部／顶部 Tab 显隐与改名、11 类首页卡片开关，在 App 内 `music.163.com/wyy-settings` 调整，无需改插件。
- 仅 iOS；`wyyad.js` 为压缩构建产物，失效需等上游重新构建。

### Telegram 重定向

24 条 Redirect，无脚本：`t.me`／`telegram.me`／`telegram.dog`（含 `www.`）的帖子、邀请、私有频道、贴纸包、分享等链接全部 302 到 `nagram://`，永不转交官方 Telegram。

注意：装了官方 Telegram 时 Universal Links 可能抢先拉起；未装 Nagram 不会回退网页。

### Muse 分流

4 条 `DOMAIN-SUFFIX`（`muse.ai`、`metaaivm.com`、`metaaiusercontent.com`、`meta.ai`），无脚本无 MITM。`muse_proxy.list` 为规则列表版，附已注释的可选 Meta 系域名，使用前把第三列 `Proxy` 换成自己的策略组名。

## 开发与测试

零依赖 Node，改脚本先跑再发版：

```bash
node tests/weibo/run.js    # 37 例样本 + 12 例开关 + 336 例 fuzz：561 条断言，51 项通过
node tests/lofter/run.js   # 熔断/fail-open + 正则命中：43 项通过
```

抓包放 `tests/weibo/corpus/`（已 gitignore），样本格式与流程见 [`tests/weibo/README.md`](tests/weibo/README.md)。

## 约定

- 改脚本必须换新版本号文件名（避 Loon 缓存），`lpx` 同步改引用；**先传脚本，再切 lpx**。
- 改动以 blob SHA 与 `git hash-object` 逐字节核对；`#!date` 精确到分；统一 LF。
- 第三方镜像（`rucu6_weibo.js`、`renren_zhui_ju.js`、`wyy.lpx`、`wyyad.js`）保持原样。

## 致谢与免责

- 微博源自 [RuCu6](https://github.com/RuCu6)／zmqcherish，辅助脚本经 ifflagged 镜像；网易云源自 [Yu9191](https://github.com/Yu9191)；人人追剧镜像自 Yuheng0101/X；Telegram 图标取自 [Nagram-iOS](https://github.com/NextAlone/Nagram-iOS) 改色。
- 仅供个人学习与自用，请遵守平台服务条款，后果自负。

<div align='center'>
<sub>有用请点 Star · 问题欢迎提 Issue</sub>
</div>
