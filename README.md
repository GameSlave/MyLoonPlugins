<div align="center">

# MyLoonPlugins

**个人自用的 [Loon](https://loon.com.cn) 插件集合**

[![Loon](https://img.shields.io/badge/Loon-3.5.1%28983%29%2B-1f6feb?style=flat-square)](https://loon.com.cn)
![Platform](https://img.shields.io/badge/Platform-iOS%20%7C%20iPadOS%20%7C%20macOS-111111?style=flat-square&logo=apple&logoColor=white)
![Plugins](https://img.shields.io/badge/Plugins-5-2ea44f?style=flat-square)

[插件一览](#插件一览) · [安装](#安装) · [开发与测试](#开发与测试) · [仓库约定](#仓库约定)

</div>

---

五个插件：**微博**、**LOFTER**、**FUCK Ads**、**网易云音乐**、**Telegram 重定向**，外加一份 Muse 分流规则。插件与脚本平铺在仓库根目录，脚本统一引用本仓库 raw 地址，不依赖第三方仓库，上游删库不影响使用。

> 非官方作品，仅覆盖本人实测可见的广告位与入口；客户端改版后可能失效。

## 插件一览

| 插件 | 用途 | 安装 |
| --- | --- | --- |
| **微博** `weibo_forward_clean.lpx` | 去广告、清会员与身份标识、清 AI 入口与营销红点，保留认证 V 与正文图片 | [一键安装](loon://import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Fweibo_forward_clean.lpx) · [备用](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Fweibo_forward_clean.lpx) |
| **LOFTER** `lofter_ads.lpx` | 去开屏与信息流广告、摘「破次元」入口、精简「我的」页、修书城刷新报错 | [一键安装](loon://import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Flofter_ads.lpx) · [备用](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Flofter_ads.lpx) |
| **FUCK Ads** `fengchao_ads.lpx` | BEARCUB自用去广告大合集。丰巢（激进版）+ 顺丰速运+ + 人人追剧：弹窗、首页营销模块、购物秒杀、信息流广告、会员营销全拦，取件寄件与金刚区入口保留 | [一键安装](loon://import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Ffengchao_ads.lpx) · [备用](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Ffengchao_ads.lpx) |
| **网易云音乐** `wyy.lpx` | 去广告，自定义底部／顶部 Tab 与首页卡片，App 内带设置页 | [一键安装](loon://import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Fwyy.lpx) · [备用](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Fwyy.lpx) |
| **Telegram 重定向** `telegram_to_nagram.lpx` | 把 t.me 等链接 302 到 `nagram://` 深链，始终由 Nagram 打开 | [一键安装](loon://import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Ftelegram_to_nagram.lpx) · [备用](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Ftelegram_to_nagram.lpx) |
| **Muse 分流** `muse_proxy.lpx` | Muse 专用域名固定走代理策略（纯规则，无脚本无 MITM） | 手动导入 raw 地址 |

Raw 地址格式：`https://raw.githubusercontent.com/GameSlave/MyLoonPlugins/main/<文件名>`

Muse 另附 `muse_proxy.list`：同为 Loon 规则语法，含已注释的可选 Meta 系域名，在「配置 → 规则 → `+` → 从 URL 添加」中使用，策略列 `Proxy` 改成自己的策略组名。

## 安装

1. 点上方「一键安装」唤起 Loon 导入；不识别 `loon://` 时用备用链接，或复制 raw 地址在 Loon → 配置 → 插件 → `+` → 从 URL 安装。
2. 导入后点一次「更新」，避开 raw 缓存。
3. 确认 MITM 已开启并信任证书（各插件的 hostname 已写在 `.lpx` 里）。
4. 杀掉 App 冷启动。LOFTER 首次冷启动若还有开屏，是本地素材缓存，第二次即消失。
5. 没效果先看 Loon 日志是否命中——多半是 MITM 未生效，不是规则失效。

> 微博要求 Loon `3.5.1(983)` 以上（`#!loon_version=3.5.1(983)`）；其余插件要求 `3.5.1(978)` 以上（Telegram 重定向用了该版本起的新版 Rewrite 语法）。

## 各插件说明

### 微博

基于 [RuCu6](https://github.com/RuCu6) 的插件修改，36 条规则（域名拦截 29 + 放行 1 + 请求改写 3 + 脚本 3，后两类已按域名族／脚本合并为并集正则），另有 7 项参数开关（`[Argument]`，默认全开）。

- 广告：开屏、信息流、评论、转发、详情、超话、搜索、视频、消息页全覆盖，追踪字段一并清掉。
- 会员标识：窄口径删 `mbtype`／`svip`／`badge*`／`icons` 等，昵称旁皇冠、铁粉标识消失；`level`／`tag`／`icon`／`credit` 不动，`verified_*` 保留（缺了红 V 会降黄 V）。
- AI 入口与营销红点：「问智搜」浮标、猜你想搜、听微博、红包卡券红点清掉，真实未读保留。
- 视频页频道只留「推荐」；识别不到推荐时整页不动。

当前主脚本 **v36**（7 个 argument 开关，默认全开；v36 起发现页搜索框彻底去掉）。回滚：把 `weibo_forward_clean.lpx` 中 1 处 `weibo_comment_clean_v36.js` 改回 `v35` 再更新插件。更旧版本已删除，需要时从 git 历史恢复。`rucu6_weibo.js` 为上游镜像，不本地改写。

### LOFTER

11 条规则（域名拦截 2 + 脚本 9）。几个与常识不同的结论，来自四次抓包：

1. 开屏是一份配置：必须从 `madr_conf` 摘掉 75 个 STARTUP 广告位，只挡拉取接口挡不住穿山甲。
2. 首页与「我的」页入口都由配置下发，按字段裁剪即可（「我的」19 → 5，白名单零命中时熔断放行，官方改名不删光）。
3. 书城是会员商城 H5，会员卡片只能页面层隐藏。
4. 书城刷新弹「网络错误」是前端在调已下线的接口，请求侧合成 `code=0` 响应解决。

### FUCK Ads

丰巢 + 顺丰速运+ + 人人追剧合并一个插件（文件名保留 `fengchao_ads.lpx`，已安装靠它更新）。丰巢：[Rule] 拦 dsp/ad/rtm.fcbox.com 广告域名，Rewrite 拦 `webchatapp.fcbox.com` 的弹窗、首页/个人中心营销模块、广告位配置与购物（秒杀/拼团/商品）接口，另借 App 版适配会员卡/满意度评价/洗护弹窗秒杀/附近机柜卡片与取件 tab 横幅（jq 只删 .data.top），1 条脚本去底栏「会员直降」中间按钮；金刚区功能入口与取件/寄件/订单/个人中心核心接口不拦。顺丰速运+：Rewrite 拦 `ucmp.sf-express.com` 信息流广告/推荐与 `mcs-mimp-web.sf-express.com` 广告列表/会员营销（为你推荐、超值福利、互寄红包、新人福利）接口；寄件/查件/订单/登录/会员基础信息不拦。人人追剧：解锁会员权限脚本镜像自 Yuheng0101/X（`renren_zhui_ju.js` 原样不改），MITM `burst.hnaiz.com`。Google 搜索重定向（可莉）：google.cn/g.cn 307 到 google.com、地图域名到 maps.google.com，合并后可删独立的 Google 重定向插件。美图秀秀去广告（可莉）：拦 adui.tg.meitu.com 广告域名，删海报初始化接口 data.vip，合并后可删独立美图秀秀插件。Pinterest 去广告（可莉）：首页信息流与相关推荐过滤 promoted 项，合并后可删独立 Pinterest 插件。激进版：营销模块整块消失，个别页面可能留白；若页面报错，关掉插件即恢复。

### 网易云音乐

源自 Yu9191，`wyyad.js` 为压缩构建产物镜像，27 项参数 + 22 条规则。底部／顶部 Tab 显隐与改名、11 类首页卡片独立开关，App 内打开 `https://music.163.com/wyy-settings` 即可调整。压缩产物无法可靠手改，失效时等上游重新构建。

### Telegram 重定向

24 条请求重定向规则，无脚本。`t.me`／`telegram.me`／`telegram.dog`（含 `www.`）的用户名、帖子、邀请、私有频道、贴纸包、分享等链接全部 302 到 `nagram://` 深链，永不转交官方 Telegram。注意：装了官方 Telegram 时 Universal Links 可能抢先拉起官方客户端，Loon 拦不到；未装 Nagram 时链接不会回退网页。

### Muse 分流

给 Muse（Muse from Meta）的专用域名固定走代理策略：`muse.ai`、`metaaivm.com`、`metaaiusercontent.com`、`meta.ai` 四条 `DOMAIN-SUFFIX`，纯规则、无脚本、无 MITM。`muse_proxy.lpx` 为插件本体；`muse_proxy.list` 为 Loon 规则列表格式，附已注释的可选 Meta 系域名（按需取消注释）。

## 开发与测试

零依赖 Node 回归测试，改脚本先跑再发版：

```bash
node tests/weibo/run.js    # 微博：37 例样本 + 12 例开关 + 336 例 fuzz，561 条断言，51 项通过
node tests/lofter/run.js   # LOFTER：熔断/fail-open + 正则命中验证，43 项通过
```

微博真实抓包可投放进 `tests/weibo/corpus/`（已 gitignore，不入库），runner 自动复跑并输出与上一版的 diff。样本格式与发版流程见 `tests/weibo/README.md`。

## 仓库约定

- 插件与脚本平铺根目录，`.lpx` 用完整 raw 地址引用脚本。
- 改脚本换带版本号的新文件名（避远程缓存），`lpx` 同步改引用；**先传新脚本，再切 lpx**。
- `#!date` 精确到分，如 `2026-12-22 09:07`。
- 第三方镜像文件（`rucu6_weibo.js`、`wyy.lpx`、`wyyad.js`）保持原样，不本地改写。
- 文件统一 LF 换行，`.gitattributes` 已固定 `eol=lf`。

## 致谢

- 微博插件源自 [RuCu6](https://github.com/RuCu6)、[zmqcherish](https://github.com/zmqcherish)，辅助脚本经 [ifflagged](https://github.com/ifflagged) 镜像。
- 网易云音乐插件及脚本源自 [Yu9191](https://github.com/Yu9191)。
- Telegram 图标以 [NextAlone/Nagram-iOS](https://github.com/NextAlone/Nagram-iOS) 的 Black 图标改色，版权归原作者。

## 免责

仅供个人学习与自用。请遵守所在平台的服务条款，因使用本插件产生的任何后果由使用者自行承担。
