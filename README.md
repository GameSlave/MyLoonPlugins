<div align='center'>

# MyLoonPlugins

**个人自用的 [Loon](https://loon.com.cn) 插件集合 · 5 个插件 + 1 份分流规则**

[![Loon](https://img.shields.io/badge/Loon-3.5.1%28983%29%2B-1f6feb?style=flat-square)](https://loon.com.cn)
![Platform](https://img.shields.io/badge/Platform-iOS%20%7C%20iPadOS%20%7C%20macOS-111111?style=flat-square&logo=apple&logoColor=white)
![Plugins](https://img.shields.io/badge/Plugins-5-2ea44f?style=flat-square)
![Rules](https://img.shields.io/badge/Rules-117-8957e5?style=flat-square)
![Tests](https://img.shields.io/badge/Tests-604%20passed-2ea44f?style=flat-square)

[插件一览](#插件一览) · [安装](#安装) · [插件详解](#插件详解) · [开发与测试](#开发与测试) · [仓库约定](#仓库约定) · [致谢](#致谢)

</div>

---

插件与脚本平铺在仓库根目录，脚本统一引用本仓库 raw 地址，不依赖第三方仓库，上游删库不影响使用。

> **非官方作品**：仅覆盖本人实测可见的广告位与入口；客户端改版后可能失效。

## 插件一览

| 插件 | 作用 | 构成 | 安装 |
| :---: | --- | :---: | --- |
| <img src='https://raw.githubusercontent.com/GameSlave/MyLoonPlugins/main/weibo_icon.png' width='32'><br>**微博**<br>`weibo_forward_clean.lpx` | 去广告、清会员与身份标识、清 AI 入口与营销红点，保留认证 V 与正文图片 | 36 条规则<br>7 项开关 | [一键安装](loon://import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Fweibo_forward_clean.lpx)<br>[备用](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Fweibo_forward_clean.lpx) |
| <img src='https://raw.githubusercontent.com/GameSlave/MyLoonPlugins/main/lofter_icon.png' width='32'><br>**LOFTER**<br>`lofter_ads.lpx` | 去开屏与信息流广告、摘「破次元」入口、精简「我的」页、修书城刷新报错 | 11 条规则 | [一键安装](loon://import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Flofter_ads.lpx)<br>[备用](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Flofter_ads.lpx) |
| <img src='https://raw.githubusercontent.com/GameSlave/MyLoonPlugins/main/fuck_ads_icon.png' width='32'><br>**FUCK Ads**<br>`fengchao_ads.lpx` | 丰巢（激进版）+ 顺丰速运+ + 人人追剧 + Google 搜索重定向 / 美图秀秀 / Pinterest 去广告大合集 | 20 条规则 | [一键安装](loon://import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Ffengchao_ads.lpx)<br>[备用](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Ffengchao_ads.lpx) |
| <img src='https://raw.githubusercontent.com/buyikun/myown/main/icon/NetEase_Music.png' width='32'><br>**网易云音乐**<br>`wyy.lpx` | 去广告，自定义底部／顶部 Tab 与首页卡片，App 内带设置页 | 22 条规则<br>27 项参数 | [一键安装](loon://import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Fwyy.lpx)<br>[备用](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Fwyy.lpx) |
| <img src='https://raw.githubusercontent.com/GameSlave/MyLoonPlugins/main/telegram_nagram_icon.png' width='32'><br>**Telegram 重定向**<br>`telegram_to_nagram.lpx` | 把 `t.me` 等链接 302 到 `nagram://` 深链，始终由 Nagram 打开 | 24 条规则 | [一键安装](loon://import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Ftelegram_to_nagram.lpx)<br>[备用](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Ftelegram_to_nagram.lpx) |
| **Muse 分流**<br>`muse_proxy.lpx` | 给 Muse（Muse from Meta）的专用域名固定走代理策略（纯规则，无脚本无 MITM） | 4 条规则 | 复制 raw 地址手动导入 |

Raw 地址格式：`https://raw.githubusercontent.com/GameSlave/MyLoonPlugins/main/<文件名>`

> **Muse 规则列表**：`muse_proxy.list` 同为 Loon 规则语法，末尾附已注释的可选 Meta 系域名。在「配置 → 规则 → `+` → 从 URL 添加」中使用，并把第三列占位的 `Proxy` 改成自己的策略组名。

## 安装

1. 点「一键安装」唤起 Loon 导入；不识别 `loon://` 时用「备用」链接，或复制 raw 地址到 Loon → 配置 → 插件 → `+` → 从 URL 安装。
2. 导入后点一次「更新」，避开 raw 缓存。
3. 确认 MITM 已开启并信任证书——各插件的 hostname 已写在 `.lpx` 里，见下方折叠清单。
4. 杀掉 App 冷启动。LOFTER 首次冷启动若还有开屏，是本地素材缓存，第二次即消失。
5. 没效果先看 Loon 日志是否命中——多半是 MITM 未生效，而不是规则失效。

> **Loon 版本**：微博要求 `3.5.1(983)` 以上（`#!loon_version=3.5.1(983)`）；其余插件要求 `3.5.1(978)` 以上（Telegram 重定向用了该版本起的新版 Rewrite 行内语法）。

<details>
<summary><b>各插件 MITM hostname 清单</b></summary>

| 插件 | hostname |
| --- | --- |
| 微博 | `api.weibo.cn, mapi.weibo.cn, api.weibo.com, mapi.weibo.com, card.weibo.com, weibo.com, ai.s.weibo.com, tqt.weibo.cn, bootpreload.uve.weibo.com, bootrealtime.uve.weibo.com, sdkapp.uve.weibo.com, wbapp.uve.weibo.com, new.vip.weibo.cn` |
| LOFTER | `ad.lofter.com, api.lofter.com, www.lofter.com` |
| FUCK Ads | `webchatapp.fcbox.com, ucmp.sf-express.com, mcs-mimp-web.sf-express.com, burst.hnaiz.com, www.google.cn, api.posters.meitu.com, api.pinterest.com` |
| 网易云音乐 | `music.163.com, ipv4.music.163.com, interface.music.163.com, interface*.music.163.com` |
| Telegram 重定向 | `t.me, telegram.me, telegram.dog, www.t.me, www.telegram.me, www.telegram.dog` |

</details>

## 插件详解

[微博](#微博) · [LOFTER](#lofter) · [FUCK Ads](#fuck-ads) · [网易云音乐](#网易云音乐) · [Telegram 重定向](#telegram-重定向) · [Muse 分流](#muse-分流)

### 微博

基于 [RuCu6](https://github.com/RuCu6) 修改。`weibo_forward_clean.lpx` 共 36 条规则：域名拦截 29 + 放行 1 + 请求改写 3 + 脚本 3；后两类已按域名族／脚本合并为并集正则，脚本指向 `weibo_comment_clean_v36.js` 与 `rucu6_weibo.js`。

| 模块 | 处理 | 表现 |
| --- | --- | --- |
| 广告 | 开屏、信息流、评论、转发、详情、超话、搜索、视频、消息页；追踪字段一并清掉 | 广告位不出现 |
| 会员标识 | 窄口径删 `mbtype`／`svip`／`badge*`／`icons` 等；`level`／`tag`／`icon`／`credit` 不动，`verified_*` 保留 | 昵称旁皇冠、铁粉、博主标识消失；红 V 不降黄 V |
| AI 入口 | 「问智搜」浮标、猜你想搜、听微博、解锁真爱粉徽章；v36 起发现页搜索框彻底去掉 | 入口与空白占位都不出现 |
| 营销红点 | 超话未读、红包、卡券、积分、签到任务等 | 归零，真实未读保留 |
| 视频页 | 频道只留「推荐」；识别不到推荐时整页不动 | 频道栏收缩，红包不出现 |

**主脚本与开关**

- 当前主脚本 **v36**（2026-12-27）：发现页搜索框彻底去掉，余同 v35。
- `[Argument]` 7 项开关，默认全开，关闭即恢复原样：`badge` 会员徽章、`ai` AI 入口、`listen` 听微博、`guess` 猜你想搜、`reward` 真爱粉徽章、`unread` 营销红点、`video` 视频页净化。
- 去广告、开屏拦截、推广追踪字段不设开关，始终开启。
- 回滚：把 `weibo_forward_clean.lpx` 中 1 处 `weibo_comment_clean_v36.js` 改回 `v35` 再更新插件。更旧版本已从仓库删除，需要时从 git 历史恢复。
- `rucu6_weibo.js` 为上游镜像，不本地改写。

### LOFTER

`lofter_ads.lpx` 共 11 条规则：域名拦截 2 + 脚本 9（8 个脚本文件）。

| 模块 | 抓手 | 表现 |
| --- | --- | --- |
| 开屏 | 从 `madr_conf` 摘掉 75 个 STARTUP 广告位；`madrs` 系接口返回无填充 | 配置层 + 响应层双保险，开屏不出创意 |
| 信息流广告 | `madrs`／`madrs_sdk`／`madrs_api`／`madr_pre` 返回无填充 | 发现、话题页信息流与吸边位不渲染 |
| 破次元与纸片人 | `tabConfig.api` 删频道，`usercounts.api`／`configs.api` 的 `pveEntry` 置空；`tango/config/list/pub` 的 `pve.splash` 置为过期 | 首页频道栏少「破次元」、悬浮入口消失、纸片人开屏视频不播 |
| 精选专区会员 | `store-vip` H5 注入页面脚本，隐藏「精选专区会员」卡片 | 书城顶部会员入口消失 |
| 精简「我的」 | `meInfo.api` 白名单 5 个入口，并关掉游戏横幅、虚拟恋人卡、钱包促销条 | 19 → 5；白名单零命中时熔断放行 |
| 书城刷新报错 | 请求侧合成 `bookStoreRank.json` 的 `code=0` 响应 | 刷新不再弹「网络错误」 |

> 结论来自 2026-12-12 四次 LOFTER iOS 8.3.78 抓包（245 + 549 + 99 + 161 条请求）。

**已知边界**：开屏脚本要求 `madr_conf` 可 MITM，否则表现为「发现页干净但开屏还在」；精选专区按页面文案定位，官方改文案需改脚本内的 `T` 常量；穿山甲若硬编码开屏位则不读配置，摘配置只能减少不能归零；首页关注／推荐时间线尚未覆盖。

### FUCK Ads

丰巢（激进版）+ 顺丰速运+ + 人人追剧，外加 Google 搜索重定向、美图秀秀去广告、Pinterest 去广告。`fengchao_ads.lpx` 共 20 条规则：域名拦截 4 + 请求改写 13 + 脚本 3；文件名保留 `fengchao_ads.lpx`，已安装的插件靠它更新。

| 子模块 | 抓手 | 效果 |
| --- | --- | --- |
| 丰巢 | `[Rule]` 拦 `dsp`／`ad`／`rtm.fcbox.com`；Rewrite 拦 `webchatapp.fcbox.com` 的弹窗、首页与个人中心营销模块、广告位配置与购物（秒杀／拼团／商品）接口；1 条脚本去底栏「会员直降」中间按钮 | 会员卡、满意度评价、洗护秒杀弹窗、附近机柜卡片与取件 tab 横幅按 jq 只删 `.data.top`；金刚区与取件／寄件／订单／个人中心核心接口不拦 |
| 顺丰速运+ | Rewrite 拦 `ucmp.sf-express.com` 信息流广告／推荐与 `mcs-mimp-web.sf-express.com` 广告列表／会员营销接口；1 条脚本净化 `module-config`／`userCentre` | 为你推荐、超值福利、互寄红包、新人福利等营销入口消失；寄件／查件／订单／登录／会员基础信息不拦 |
| 人人追剧 | 脚本 `renren_zhui_ju.js`（镜像自 Yuheng0101/X，原样不改），MITM `burst.hnaiz.com` | 解锁会员权限 |
| Google 搜索重定向 | `google.cn`／`g.cn` 307 到 `google.com`，地图域名 307 到 `maps.google.com` | 合并后可删独立的重定向插件 |
| 美图秀秀 | 拦 `adui.tg.meitu.com`；删海报初始化接口 `api.posters.meitu.com/common/init.json` 的 `data.vip` | 合并后可删独立的去广告插件 |
| Pinterest | 过滤 `api.pinterest.com` 首页信息流与相关推荐中的 `is_promoted` 项 | 合并后可删独立的去广告插件 |

> **激进版**：营销模块整块消失，个别页面可能留白；若页面报错，关掉插件即恢复。

### 网易云音乐

源自 [Yu9191](https://github.com/Yu9191)。`wyy.lpx` 共 27 项参数 + 22 条规则（域名拦截 4 + 请求改写 8 + 脚本 10），`wyyad.js` 为压缩构建产物镜像，10 条脚本规则共用。

| 模块 | 抓手 | 表现 |
| --- | --- | --- |
| 广告域名与接口 | 4 条素材域名 REJECT；8 条广告／推广／曝光／商店配置接口 `reject_dict(200)` | 素材请求被拒，对应接口返回空响应 |
| 评论区与红点 | `x?e?api/batch`、评论楼层／预加载／插入资源、`v1/user/info` | 按 tag「通用（评论区/广告/红点）」裁剪响应中的广告与红点 |
| 顶部／底部 Tab | `link/home/framework/tab`、`link/home/framework/top/tab` | 按参数隐藏／改名；底部默认隐藏漫游／关注／搜索（保留发现、笔记），顶部默认只显「心动」 |
| 首页卡片 | `homepage/block/page`、`link/page/rcmd/...` | 11 类卡片独立开关；BANNER 中「活动」「广告」被过滤 |
| 其余广告位 | 收银台弹窗、免流推广弹窗、发现页、我的页面、未互关提示 | 弹窗置空、资源裁剪、内置文案处理 |
| 去广告设置 | `https://music.163.com/wyy-settings` | App 内进入即可调参，无需改插件 |

**参数分组**（`[Argument]` 27 项）

| 分组 | 参数 | 说明 |
| --- | --- | --- |
| 底部 Tab 显隐 | `FX` `MY` `DT` `GZ` `SOU` | 开启即隐藏，重启 App 生效 |
| 底部 Tab 名称 | `SY_NAME` `WD_NAME` `MY_NAME` `DT_NAME` `FX_NAME` | 留空保持原名 |
| 顶部 Tab 显隐 | `XD` `YY` `BK` `TS` `HDTAB` | 开启即显示 |
| 首页卡片 | `PRGG` `PRDRD` `PRSCVPT` `PRST` `HMPR` `PRRR` `PRRK` `PRMST` `PRCN` `PRPRS` `PRRSS` | 开启即显示，下拉刷新后生效 |
| 调试 | `LogLevel` | 可选 `info`／`off`／`error`／`warn`／`debug`／`all` |

**已知边界**：仅声明支持 iOS（`#!system=ios`）；脚本是压缩构建产物，无法可靠手改，失效时只能等上游重新构建。

### Telegram 重定向

`telegram_to_nagram.lpx` 共 24 条请求重定向规则，无脚本。`t.me`／`telegram.me`／`telegram.dog`（含 `www.`）链接全部 302 到 `nagram://` 深链，永不转交官方 Telegram。

| 链接形式 | 跳转目标 |
| --- | --- |
| `/<用户名>`、`/<用户名>/<帖子>`、`/<用户名>/<主题>/<帖子>`、`/<用户名>?start=…` | `nagram://resolve?domain=…`（带 `post`／`thread`／原查询串） |
| `/+<邀请码>`、`/joinchat/<邀请码>` | `nagram://join?invite=…` |
| `/c/<频道ID>/<帖子>`、`/c/<频道ID>/<主题>/<帖子>` | `nagram://privatepost?channel=…&post=…&thread=…` |
| `/s/<频道>`、`/s/<频道>/<帖子>`（网页预览） | `nagram://resolve?domain=…` |
| `/addstickers`、`/addemoji`、`/addlist`、`/setlanguage`、`/addtheme`、`/nft` | 对应的 `nagram://addstickers` 等深链 |
| `/share/url`、`/invoice`、`/giftcode`、`/login`、`/confirmphone` | `nagram://msg_url`、`nagram://invoice` 等 |
| `/m/<slug>` | `nagram://message?slug=…` |

**原理**：Nagram 把 `na://`、`nagram://` 规范化为 `tg://` 走同一套解析，而 `na`、`nagram` 永不转交官方 Telegram，因此统一跳到 `nagram://`。全部为 Loon 新版 Rewrite 的 `redirect(302, …)` 行内规则，无脚本、无外部资源。

**注意**：同时装了官方 Telegram 时，iOS 的 Universal Links 可能在请求发出前就拉起官方客户端，Loon 拦不到；未装 Nagram 时 `nagram://` 无应用响应，不会回退网页；`?comment=`、`?single` 等查询参数会原样拼进深链但被 Nagram 忽略。

### Muse 分流

给 Muse（Muse from Meta）的专用域名固定走代理策略，纯规则、无脚本、无 MITM。`muse_proxy.lpx` 仅 4 条 `DOMAIN-SUFFIX`：`muse.ai`、`metaaivm.com`、`metaaiusercontent.com`、`meta.ai`。

`muse_proxy.list` 为 Loon 规则列表格式，末尾附已注释的可选 Meta 系域名（`meta.com`、`facebook.com`、`instagram.com`、`threads.net`、`whatsapp.com` 等）：已有全局 Meta 代理规则时不必取消注释；规则第三列的 `Proxy` 是占位，需替换为实际策略组名。

## 开发与测试

零依赖 Node 回归测试，不需要 `npm install`，改脚本先跑再发版：

```bash
node tests/weibo/run.js     # 微博：fixtures + 开关 + 畸形 fuzz
node tests/lofter/run.js    # LOFTER：熔断/fail-open + 正则命中
```

| 套件 | 覆盖 | 当前结果 |
| --- | --- | --- |
| `tests/weibo/` | 37 例样本 + 12 例开关 + 336 例畸形 fuzz | 561 条断言，51 项通过 |
| `tests/lofter/` | 熔断／fail-open + 正则命中验证 | 43 项通过 |

微博真实抓包投放进 `tests/weibo/corpus/`（已 gitignore，不入库），runner 自动复跑并输出与上一版的 diff；`--no-corpus` 可跳过。样本格式与发版流程见 [`tests/weibo/README.md`](tests/weibo/README.md)。

## 仓库结构

```
MyLoonPlugins/
├── README.md
├── .gitattributes                       # 固定 LF 换行
│
├── weibo_forward_clean.lpx              # 微博插件（36 条规则 · 7 项开关）
├── weibo_comment_clean_v36.js           # 微博主脚本
├── weibo_comment_clean_v35.js           # 微博回滚基线
├── rucu6_weibo.js                       # 微博开屏辅助（上游镜像）
├── weibo_icon.png
│
├── lofter_ads.lpx                       # LOFTER 插件（11 条规则）
├── lofter_startup_conf.js               # 开屏：摘 STARTUP 广告位
├── lofter_ad_block.js                   # 广告拉取接口返回无填充
├── lofter_tab_config.js                 # 首页频道：摘「破次元」
├── lofter_pve_entry.js                  # 首页悬浮入口 pveEntry 置空
├── lofter_pve_splash.js                 # 纸片人开屏视频置过期
├── lofter_store_vip_clean.js            # 书城「精选专区」会员卡隐藏
├── lofter_store_rank_fix.js             # 书城刷新报错补位
├── lofter_mine_slim.js                  # 「我的」页白名单熔断
├── lofter_icon.png
│
├── fengchao_ads.lpx                     # FUCK Ads 插件（20 条规则）
├── fengchao_clean.js                    # 丰巢底栏「会员直降」清理
├── sf_clean.js                          # 顺丰速运+ 营销模块净化
├── renren_zhui_ju.js                    # 人人追剧解锁（上游镜像）
├── fuck_ads_icon.png
│
├── wyy.lpx                              # 网易云音乐插件（22 条规则 · 27 项参数）
├── wyyad.js                             # 网易云音乐脚本（压缩构建镜像）
│
├── telegram_to_nagram.lpx               # Telegram 重定向（24 条规则）
├── telegram_nagram_icon.png
│
├── muse_proxy.lpx                       # Muse 分流插件（4 条规则）
├── muse_proxy.list                      # Muse 分流规则列表
│
└── tests/
    ├── weibo/                           # 微博回归测试（fixtures + fuzz + corpus）
    └── lofter/run.js                    # LOFTER 回归测试
```

## 仓库约定

| 约定 | 说明 |
| --- | --- |
| 平铺与引用 | 插件与脚本平铺根目录，`.lpx` 用完整 raw 地址引用脚本 |
| 发版顺序 | 改脚本换带版本号的新文件名（避远程缓存），`lpx` 同步改引用；**先传新脚本，再切 lpx** |
| 时间戳 | `#!date` 精确到分，如 `2026-12-22 09:07` |
| 改动校验 | 以 blob SHA 与 `git hash-object` 逐字节核对，不靠文件大小判断 |
| 第三方镜像 | `rucu6_weibo.js`、`renren_zhui_ju.js`、`wyy.lpx`、`wyyad.js` 保持原样，不本地改写 |
| 换行 | 统一 LF，`.gitattributes` 已固定 `eol=lf` |

## 致谢

- 微博插件源自 [RuCu6](https://github.com/RuCu6)、[zmqcherish](https://github.com/zmqcherish)，去广告辅助脚本经 [ifflagged](https://github.com/ifflagged) 镜像；主脚本由本仓库维护。
- LOFTER 插件与 8 个脚本为本仓库抓包与维护。
- FUCK Ads 中人人追剧解锁脚本镜像自 Yuheng0101/X；Google 搜索重定向、美图秀秀、Pinterest 三块取自可莉的规则整理。
- 网易云音乐插件及脚本源自 [Yu9191](https://github.com/Yu9191)。
- Telegram 图标以 [NextAlone/Nagram-iOS](https://github.com/NextAlone/Nagram-iOS) 的 Black 图标改色，版权归原作者所有。

## 免责

仅供个人学习与自用。请遵守所在平台的服务条款，因使用本插件产生的任何后果由使用者自行承担。

<div align='center'>
<sub>如果这些插件对你有用，点个 Star 就是最好的支持 · 问题欢迎提 Issue</sub>
</div>
