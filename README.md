<div align="center">

# MyLoonPlugins

**个人自用的 Loon 插件集合 · 当前收录 4 个插件**

[![Loon](https://img.shields.io/badge/Loon-3.5.1%28978%29%2B-1f6feb?style=flat-square)](https://loon.com.cn)
![Platform](https://img.shields.io/badge/Platform-iOS%20%7C%20iPadOS%20%7C%20macOS-111111?style=flat-square&logo=apple&logoColor=white)
![Plugins](https://img.shields.io/badge/Plugins-4-2ea44f?style=flat-square)

[插件一览](#插件一览) · [安装](#安装) · [微博](#微博) · [LOFTER](#lofter) · [网易云音乐](#网易云音乐) · [Telegram 重定向](#telegram-重定向) · [仓库约定](#仓库约定)

</div>

---

个人自用的 [Loon](https://loon.com.cn) 插件集合，当前收录四个插件：**微博**、**LOFTER**、**网易云音乐**、**Telegram 重定向**。

所有插件本体与脚本均平铺在本仓库根目录，脚本统一引用本仓库的 raw 地址（Telegram 重定向为纯规则，无脚本），不依赖第三方仓库，上游删库不影响使用。

> **注意**：非官方作品，仅覆盖本人实测可见的广告位与入口；客户端改版后可能失效。

## 插件一览

| 插件 | 用途 | 本体 | 规则构成 | 文档 |
| --- | --- | --- | --- | --- |
| 微博 | 去广告、清会员与身份标识、清 AI 入口与营销红点 | `weibo_forward_clean.lpx` | 拦截 29 + 放行 1 + 请求改写 23 + 脚本 29 = 82 | [微博](#微博) |
| LOFTER | 去开屏与信息流广告、去「破次元」「精选专区」入口、精简「我的」页、补位书城失效接口 | `lofter_ads.lpx` | 域名拦截 2 + 脚本 9 = 11 | [LOFTER](#lofter) |
| 网易云音乐 | 去广告、自定义底部／顶部 Tab 与首页卡片 | `wyy.lpx` | 参数 27 项 + 规则 22 条（域名拦截 4 + 请求改写 8 + 脚本 10） | [网易云音乐](#网易云音乐) |
| Telegram 重定向 | 把 t.me 等链接 302 到 `nagram://` 深链，始终由 Nagram 打开 | `telegram_to_nagram.lpx` | 请求重定向 24（无脚本） | [Telegram 重定向](#telegram-重定向) |

> 规则数按 `.lpx` 各节的有效行统计，不含注释与 `[MITM]`，与 Loon 插件详情展示的口径一致。

## 安装

### 一键安装

在 Safari 中点击对应「一键安装」即可直接唤起 Loon 导入插件（`loon://import?plugin=…`）。若当前客户端不识别 `loon://`，点「备用链接」（统一链接 `https://www.nsloon.com/openloon/…`）。

| 插件 | 一键安装 | 备用链接 | Raw 地址（手动导入） |
| --- | --- | --- | --- |
| 微博 | [**安装微博 →**](loon://import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Fweibo_forward_clean.lpx) | [备用](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Fweibo_forward_clean.lpx) | `https://raw.githubusercontent.com/GameSlave/MyLoonPlugins/main/weibo_forward_clean.lpx` |
| LOFTER | [**安装 LOFTER →**](loon://import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Flofter_ads.lpx) | [备用](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Flofter_ads.lpx) | `https://raw.githubusercontent.com/GameSlave/MyLoonPlugins/main/lofter_ads.lpx` |
| 网易云音乐 | [**安装网易云音乐 →**](loon://import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Fwyy.lpx) | [备用](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Fwyy.lpx) | `https://raw.githubusercontent.com/GameSlave/MyLoonPlugins/main/wyy.lpx` |
| Telegram 重定向 | [**安装 Telegram 重定向 →**](loon://import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Ftelegram_to_nagram.lpx) | [备用](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Ftelegram_to_nagram.lpx) | `https://raw.githubusercontent.com/GameSlave/MyLoonPlugins/main/telegram_to_nagram.lpx` |

### 安装步骤

1. 点上方「一键安装」，或复制 Raw 地址：Loon → 配置 → 插件 → 右上角 `+` → 从 URL 安装。
2. 在插件列表点一次「更新」。本仓库改动频繁，首次添加后建议手动更新，避开 raw 缓存。
3. 确认 MITM hostname 已覆盖并已信任证书：

   | 插件 | MITM hostname |
   | --- | --- |
   | 微博 | `api.weibo.cn, mapi.weibo.cn, api.weibo.com, mapi.weibo.com, card.weibo.com, weibo.com, ai.s.weibo.com, tqt.weibo.cn, bootpreload.uve.weibo.com, bootrealtime.uve.weibo.com, sdkapp.uve.weibo.com, wbapp.uve.weibo.com, new.vip.weibo.cn` |
   | LOFTER | `ad.lofter.com, api.lofter.com, www.lofter.com` |
   | 网易云音乐 | `music.163.com, ipv4.music.163.com, interface.music.163.com, interface*.music.163.com` |
   | Telegram 重定向 | `t.me, telegram.me, telegram.dog, www.t.me, www.telegram.me, www.telegram.dog` |

4. 杀掉 App 进程冷启动。LOFTER 第一次冷启动若仍有开屏，是客户端本地素材缓存（`cacheSize:5`），第二次即消失。
5. 看 Loon 日志确认规则命中；无日志多半是 MITM 未生效，而不是规则失效。

> 四个插件的 `#!loon_version` 均为 `3.5.1(978)`；Telegram 重定向使用该版本起的新版 Rewrite 行内语法，低于 `3.5.1(978)` 不支持。

## 微博

> **一键安装**：[`weibo_forward_clean.lpx`](loon://import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Fweibo_forward_clean.lpx) · [备用链接](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Fweibo_forward_clean.lpx)

基于 [RuCu6](https://github.com/RuCu6) 的微博插件修改：去广告、清会员与身份标识，**保留认证 V 与正文图片**。

### 效果

| 模块 | 处理 | 表现 |
| --- | --- | --- |
| 广告 | 开屏、信息流、评论区、转发区、详情页、超话、发现页、搜索页、视频流、消息页、任务中心 | 广告位不出现；`promotion`／`tail_incentives`／`ad_info` 等追踪字段一并清掉 |
| 会员标识 | 全接口窄口径删会员字段：`mbtype`／`mbrank`／`svip`／`vvip`／`vip_*`／`badge*`／`icons`／`member*`／`cardid`，以及昵称后缀 `screen_name_suffix*` | 昵称旁的皇冠、铁粉、博主标识消失；`level`／`tag`／`icon`／`credit` 不动（属账号等级与信用，删了误伤）；`verified_*`、`user_credit` 保留（缺了红 V 会降黄 V） |
| 转发 | 详情页「转发」tab（`container_detail_forward`）与转发列表（`repost_timeline`） | 转发者、原博作者的会员标识消失；广告照旧过滤，真实转发保留 |
| AI 入口 | 「问智搜」浮标、「猜你想搜」、「听微博」、「解锁真爱粉徽章」、智搜预载 | 各页面浮标与入口消失；评论区保留底栏外壳、删 AI 按钮并去掉 `_floating_left_side` 后缀，AI 入口与空白占位都不出现（液态底栏样式随之退回普通底栏） |
| 营销红点 | 超话未读、红包、卡券、积分、签到任务 | 归零；`notification`、`card_background`、`video_airbubbles` 属正常提醒，保留 |
| 视频页 | 频道只留「推荐」，清红包与右上角入口 | 频道栏收缩，红包弹窗不再出现 |

### 规则构成

`weibo_forward_clean.lpx` 共 82 条：

- `[Rule]` 30：域名拦截 26 + QUIC 阻断 `AND` 2 + 私有 HTTPDNS 明文 IP 正则 1 + 放行 `uve.weibo.com` 1（必须排在 REJECT 之后）。
- `[Rewrite]` 23：请求侧直接 `reject_dict(200)`，覆盖开屏、信息流、评论、搜索、视频、任务中心等接口。
- `[Script]` 29：全部指向本仓库脚本（`weibo_comment_clean_v34.js` 14 处、`rucu6_weibo.js` 15 处）。

### 文件

| 文件 | 说明 |
| --- | --- |
| `weibo_forward_clean.lpx` | 插件本体，82 条规则 |
| `weibo_comment_clean_v34.js` | 主脚本：去广告、清标识、清 AI 入口与红点，含转发区/转发列表；v34 为等价重构（合并冗余、删死代码），行为与 v33 一致（本仓库维护） |
| `weibo_comment_clean_v33.js` | 上一版（健壮性兜底与徽章清理窄口径修正，保留作回滚参照） |
| `weibo_comment_clean_v32.js` | 上一版（保留作回滚参照） |
| `weibo_comment_clean_v31.js` | 更早一版（与 v32 输出一致，保留作回滚参照） |
| `weibo_comment_clean_v28.js` | 原始 v28（当前行为基线，保留作回滚参照） |
| `rucu6_weibo.js` | 去广告辅助脚本，镜像自上游（原 `ifflagged/Romeo`） |

> 2026-12-20 清理：已无引用的 `weibo_comment_clean_v24`～`v27`、`v29`、`v30` 与 `weibo_ads.js`（转发区已由自建脚本接管）已从仓库移除，需要时从 Git 历史取回。

### 版本

当前 **v34**（2026-12-21）：等价重构——合并 cards/card_group 两级过滤、for+push 过滤循环、真值删除与全局清理兜底为公共 helper，删不可达分支与注释死代码，头注释精简；fixtures+fuzz+随机变异共 1010 例与 v33 输出逐字节一致。

v33（2026-12-21）：健壮性与一致性修正——主流程加兜底（解析失败或分支抛错不再整响应放行，仍跑全局清理）；`removeCommentBadges` 不再任意深度删除 `icon`/`tag`/`level`/`credit` 等功能字段，用户白名单保留 `idstr`/`following`；`isAd` 补 `is_ad`/`is_ads` 并加类型守卫。插件侧删除两条死规则（`checkin/show` 脚本路由、`sdkmonitor.biz.weibo.com` 改写，均已被上层规则拦截），[Script] 主机名与 [Rewrite] 对齐为 `m?api.weibo.c(n|om)`，[MITM] 由全子域收窄为实际用到的主机列表。已真机验证正常。

v32（2026-12-20）：功能与 v31 完全一致，只做第二轮冗余清理——合并搜索页两套相同的 `items` 过滤和 `searchall` 的 `mblog` 清理，删掉被全局清理覆盖的 `comments` 分支、重复 `removeAvatar` 与购物列表清空，把 `darwin_tag_ad` 并入 `stripPromotionTrace` 的同一次遍历，并简化菜单／频道过滤（62,607 → 56,979 字节，1516 → 1350 行）。263 条抓包语料与 v31 输出逐字节一致，另 800 组随机结构对比 0 差异。

v31（2026-12-20）：功能回退到 v28，并把重复的深度遍历、字段清理合并为 `walkDeep` 与常量/辅助函数（69,090 → 62,607 字节，1727 → 1516 行）。

v28（2026-12-20）：删 `ai_search` 并去掉 `_floating_left_side` 后缀，空白占位消失但液态底栏也消失（当前行为基线）。

v29/v30（2026-12-20，已废弃）：v29 恢复槽位并改用透明图标，液态底栏回来但留空胶囊；v30 又试图删 `category`／`itemExt`，未验证即回退。

v27（2026-12-20）：修评论区液态底栏被连带移除——原逻辑删掉 `ai_search` 后若 `cell_item` 只剩样式字段就整块删 `bottom_bar_dyna`，改为保留外壳、仅删 AI 按钮。

v26（2026-12-20）：修转发漏会员标识，接管 `container_detail_forward` 与 `repost_timeline`，沿用各自广告过滤后统一走 `stripMemberBadges`。

v25（2026-12-11）：修搜索/视频/长文接口与 `/2/users/show` 的会员标识漏点。

回滚：把 `weibo_forward_clean.lpx` 中 14 处 `weibo_comment_clean_v34.js` 改回 `weibo_comment_clean_v33.js`（上一版）、`weibo_comment_clean_v31.js`（等价精简前）或 `weibo_comment_clean_v28.js`（原始行为基线），再更新插件。更早版本与 `weibo_ads.js` 已从仓库移除，需要时从 Git 历史取回。

### 已知边界

- 看图页图片下方的「微信／朋友圈／QQ／保存图片」图标是 App 本地渲染，抓包中无对应字段，插件不去也不打算去。
- 分享面板 `/2/client/sharetype` 试过裁剪，实测无可见变化，已整体撤回。该接口下发的配置不决定面板渲染项。
- `/2/client/abserver_list` 的 343 项 AB 开关可以批量关，但会牵连首页框架开关，风险过高，未采纳。
- 只针对 iOS 端实测；Android 接口差异未验证。

## LOFTER

> **一键安装**：[`lofter_ads.lpx`](loon://import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Flofter_ads.lpx) · [备用链接](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Flofter_ads.lpx)

去开屏与信息流广告、精简「我的」页 19 个入口为 5 个、摘掉首页「破次元」恋人频道与悬浮入口、隐藏书城「精选专区」会员卡片，并修掉书城刷新弹「网络错误」。

### 效果

| 模块 | 抓手 | 表现 |
| --- | --- | --- |
| 开屏 | `madr_conf` 摘掉 75 个 STARTUP 广告位 + 四条填充接口置空 | 开屏不再出创意（配置层 + 响应层双保险） |
| 发现/话题页广告 | `madrs` / `madrs_sdk` / `madrs_api` / `madr_pre` 返回无填充 | 信息流、领域横幅、吸边位不渲染 |
| 破次元恋人 | `tabConfig.api` 删频道 + `usercounts.api`／`configs.api` 的 `pveEntry` 置 null | 首页频道栏少一个，悬浮入口消失 |
| 精选专区会员 | 页面注入，隐藏「精选专区会员」卡片 | 书城顶部会员入口消失 |
| 精简「我的」 | `meInfo.api` 白名单 5 个入口 + 关游戏横幅／虚拟恋人卡／钱包促销条 | 19 → 5 |
| 书城刷新报错 | 请求侧合成 `recommend/bookStoreRank.json` 响应 | 刷新不再弹「网络错误」 |

### 四条与常识不同的结论

1. 开屏不是一条接口，而是一份配置——必须从 `madr_conf` 里摘掉 75 个 STARTUP 广告位，只挡拉取接口挡不住穿山甲。
2. 首页与「我的」页的入口都由配置下发，按字段裁剪即可，不必逐页屏蔽。
3. 底栏「书城」实为会员商城 H5，会员卡片由前端 bundle 渲染，接口里没有对应字段，只能页面层隐藏。
4. 书城刷新弹「网络错误」不是插件引起的：前端仍在调已下线的 `recommend/bookStoreRank.json`（2026-11-27 起 404），而该 H5 的请求封装对任何失败都弹同一句 toast。解法是请求侧直接合成 `code=0` 的响应，连请求都不发出去。

以上结论来自 2026-12-12 四次 LOFTER iOS 8.3.78 抓包（245 + 549 + 99 + 161 条请求）。

### 文件

| 文件 | 说明 |
| --- | --- |
| `lofter_ads.lpx` | 插件本体，11 条规则（域名拦截 2 + 脚本 9，其中 1 条为请求侧） |
| `lofter_startup_conf.js` | 广告配置：摘掉全部 STARTUP 开屏广告位（开屏的根本解法） |
| `lofter_ad_block.js` | 四条广告拉取接口（含开屏预加载）返回「无填充」 |
| `lofter_tab_config.js` | 首页频道栏：摘掉「破次元」频道 |
| `lofter_pve_entry.js` | 首页悬浮入口：`usercounts.api`／`configs.api` 的 `pveEntry` 置空 |
| `lofter_store_vip_clean.js` | 书城「精选专区」H5：隐藏「精选专区会员」卡片 |
| `lofter_store_rank_fix.js` | 书城刷新报错：`bookStoreRank.json` 请求侧补一个 `code=0` 响应 |
| `lofter_mine_slim.js` | 「我的」页：入口白名单 + 去运营卡片与促销条 |
| `lofter_pve_splash.js` | 纸片人（PVE）首页开屏视频置为已过期 |

### 已知边界

- 开屏脚本要生效，`madr_conf` 必须能 MITM 成功；否则表现为「发现页干净但开屏还在」。
- 「挑战」入口不做处理。此前一版曾在 `newTag.api` 里把 `challengeTagVO` 置 null，已整体撤回。
- 书城补位返回的是空 `list`，不伪造榜单内容；榜单本身由新接口 `newapi/bookstore/rank/home` 提供。
- 精选专区靠页面文案「精选专区会员」定位，官方改文案即失效，届时改脚本里的 `T` 常量。
- 穿山甲若硬编码开屏位则不读配置，摘配置只能减少不能归零；彻底屏蔽需封 `*.pangle*.com`，代价是影响其它 App 的激励视频，本插件不做。
- TapADN（`adn.tapapis.cn`）竞价响应为 `tap_cryptor` 加密体，无法改写，插件不对它做断言。
- 仍未覆盖「首页关注/推荐」时间线（四次抓包都没进首页信息流）。

## 网易云音乐

> **一键安装**：[`wyy.lpx`](loon://import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Fwyy.lpx) · [备用链接](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Fwyy.lpx)

去广告并自定义客户端界面：隐藏／改名底部与顶部 Tab、增删首页卡片，并在 App 内提供「去广告设置」页。

插件源自 Yu9191 的 `wyy.lpx`（原作者仓库 `Yu9191/NeteasemusicAd` 已 404，现存副本取自 `buyikun/myown`）；`wyyad.js` 为 2026-11-25 19:00 的 Rollup 构建（143 KB），原为上游独立脚本，已镜像到本仓库并把 10 处脚本地址全部指向本地，无外部脚本依赖。

### 效果

| 模块 | 抓手 | 表现 |
| --- | --- | --- |
| 广告域名与接口 | 4 条素材域名 REJECT；8 条广告／推广／曝光／商店配置接口改写为 `reject_dict(200)` | 广告素材域名请求被拒，对应接口返回空响应（`/x?e?api/ad`、`delivery/*`、`search/default` 等） |
| 评论区与红点 | `x?e?api/batch`、评论楼层／预加载／插入资源、`v1/user/info` 等 | 脚本按 tag「通用（评论区/广告/红点）」裁剪响应中的广告与红点元素 |
| 顶部／底部 Tab | `link/home/framework/tab`、`link/home/framework/top/tab` | 按参数隐藏／改名 Tab；底部默认隐藏漫游／关注／搜索（保留发现、笔记），顶部默认仅显示「心动」（「推荐」始终显示） |
| 首页卡片 | `homepage/block/page`、`link/page/rcmd/...` | 11 类卡片独立开关；默认保留雷达歌单、你的专属歌单、私房推荐歌曲、红心相似歌曲；BANNER 中「活动」「广告」项被过滤 |
| 其余广告位 | 收银台弹窗、免流推广弹窗、发现页、我的页面、未互关提示 | 收银台与免流弹窗置空；发现页、我的页面资源裁剪；`user/follow/users/mixed/get` 未互关提示按内置文案处理（`FOLLOW_TIP` 默认开启） |
| 去广告设置 | `https://music.163.com/wyy-settings`（请求侧命中）；脚本 tag「去广告设置页」 | App 内进入设置页即可调整参数，无需改插件 |

### 参数

`[Argument]` 共 27 项：

- 底部 Tab 显隐 5 项：`FX`（发现）、`MY`（漫游）、`DT`（笔记）、`GZ`（关注）、`SOU`（搜索），开启即隐藏，重启 App 生效。
- 底部 Tab 名称 5 项：`SY_NAME`、`WD_NAME`、`MY_NAME`、`DT_NAME`、`FX_NAME`，留空保持原名。
- 顶部 Tab 显隐 5 项：`XD`（心动）、`YY`（音乐）、`BK`（播客）、`TS`（听书）、`HDTAB`（活动 Tab），开启即显示。
- 首页卡片 11 项：`PRGG`、`PRDRD`、`PRSCVPT`、`PRST`、`HMPR`、`PRRR`、`PRRK`、`PRMST`、`PRCN`、`PRPRS`、`PRRSS`，开启即显示，下拉刷新后生效。
- 调试：`LogLevel`，可选 `info`／`off`／`error`／`warn`／`debug`／`all`。

### 文件

| 文件 | 说明 |
| --- | --- |
| `wyy.lpx` | 插件本体，27 项参数 + 22 条规则（域名拦截 4 + 请求改写 8 + 脚本 10） |
| `wyyad.js` | 全部逻辑的单文件压缩构建，10 条脚本规则共用 |

### 已知边界

- 仅声明支持 iOS（`#!system=ios`）；Android 未验证。
- 脚本是压缩构建产物，无法可靠手改；客户端改版导致失效时只能等上游重新构建。
- 「去广告设置页」依赖对 `music.163.com` 的 MITM 才能注入；`LogLevel` 调到 `debug` 可在 Loon 日志看到脚本内部处理记录。
- 插件图标指向外部仓库 `buyikun/myown`；图标失效不影响插件功能。

## Telegram 重定向

> **一键安装**：[`telegram_to_nagram.lpx`](loon://import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Ftelegram_to_nagram.lpx) · [备用链接](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FGameSlave%2FMyLoonPlugins%2Fmain%2Ftelegram_to_nagram.lpx)

把 `t.me` / `telegram.me` / `telegram.dog` 链接（含 `www.` 前缀）以 302 跳到 Nagram 自己的深链，点击链接不再进官方 Telegram 或网页预览。插件描述：**让聊天更自由。**

### 原理

- Nagram iOS 在 `Info.plist` 注册了 `telegram`、`nagram`、`tg`、`na` 与构建期 app-specific scheme。
- 上游 `submodules/TelegramUI/Sources/OpenUrl.swift` 把 `na://`、`nagram://` 规范化为 `tg://` 后走同一套解析，因此 `nagram://resolve?domain=…` 与 `tg://resolve?domain=…` 等价。
- `Nagram/AppLifecycle/NagramTelegramSchemeHandoff.swift` 注明：`na`、`nagram` 是 Nagram 自己的入口，永不转交官方 Telegram；只有 `tg`、`telegram` 在关闭「注册 Telegram 链接」时才会被转交。所以插件统一跳到 `nagram://`，不会误拉起官方客户端。
- 全部为 Loon 新版 Rewrite 的 `request … then redirect(302, "nagram://…")` 行内规则，无脚本、无外部资源；依赖 Loon 3.5.1(978) 起的新语法。

### 链接映射

| 链接形式 | 跳转目标 |
| --- | --- |
| `t.me/<用户名>`、`t.me/<用户名>?start=…`、`t.me/<用户名>/<帖子>`、`t.me/<用户名>/<主题>/<帖子>` | `nagram://resolve?domain=…`（带 `post` / `thread` / 原查询串） |
| `t.me/+<邀请码>`、`t.me/joinchat/<邀请码>` | `nagram://join?invite=…` |
| `t.me/c/<频道ID>/<帖子>`、`t.me/c/<频道ID>/<主题>/<帖子>` | `nagram://privatepost?channel=…&post=…&thread=…` |
| `t.me/s/<频道>`、`t.me/s/<频道>/<帖子>`（网页预览） | `nagram://resolve?domain=…` |
| `addstickers` / `addemoji` / `addlist` / `setlanguage` / `addtheme` / `nft` / `m` | 对应的 `nagram://addstickers` 等深链 |
| `share/url`、`invoice`、`giftcode`、`login`、`confirmphone` | 对应的 `nagram://msg_url` 等深链 |

### 文件

| 文件 | 说明 |
| --- | --- |
| `telegram_to_nagram.lpx` | 插件本体，24 条请求重定向规则，无脚本 |
| `telegram_nagram_icon.png` | 插件图标：Nagram 深色图标（蓝色 N），以 Nagram-iOS 的 Black 图标为底改色 |

### 已知边界

- 只拦截真实发出的 HTTPS 请求（Safari、App 内网页视图等）。若同时装了官方 Telegram，iOS 的 Universal Links 可能在请求发出前就由系统直接拉起官方客户端，Loon 拦不到这条路径。
- `?comment=`、`?single` 等 `resolve` 不认识的查询参数会原样拼进深链但被 Nagram 忽略：帖子能打开，但不会定位到评论区或单帖视图。
- 未安装 Nagram 时 `nagram://` 无应用响应，链接不会回退到网页。
- 必须开启 MITM 并信任证书，`t.me` 等域名的 HTTPS 解密未生效时插件不会命中；Loon 低于 3.5.1(978) 不支持新版 Rewrite 语法。
- 规则已用等价正则脚本校验（24 条全部可解析，37 条样例 URL 全部通过），Loon 真机效果待实测。

## 仓库约定

- 插件本体 `.lpx` 与脚本平铺在根目录，`.lpx` 用完整 raw 地址引用，不用相对路径。
- 改脚本必须换文件名（带版本号），以规避 Loon 对远程脚本的缓存；`lpx` 同步改引用。
- 上线顺序固定：**先传新脚本，再把 `lpx` 切过去**。`lpx` 先指向不存在的文件，Loon 会立刻报资源异常。
- 改动后用 blob SHA 与本地 `git hash-object` 逐字节核对，不靠文件大小判断。
- `#!date` 精确到分；`#!name`／`#!desc` 沿用原作者原文。
- 文件统一 LF 换行，避免 Windows 下 `core.autocrlf` 引入 CRLF 导致 blob SHA 变化。
- 第三方来源文件（`rucu6_weibo.js`、`wyy.lpx`、`wyyad.js`）保持原始内容镜像，不本地改写。

## 致谢

- 微博插件源自 [RuCu6](https://github.com/RuCu6)、[zmqcherish](https://github.com/zmqcherish)，去广告辅助脚本经 [ifflagged](https://github.com/ifflagged) 的 `Romeo` 仓库镜像。
- 网易云音乐插件及脚本源自 [Yu9191](https://github.com/Yu9191)，`wyyad.js` 取自 `ifflagged/Miami` 的镜像副本。
- `telegram_nagram_icon.png` 以 [NextAlone/Nagram-iOS](https://github.com/NextAlone/Nagram-iOS) 仓库的 Nagram Black 图标为底改色（蓝色 N），原图标版权归 Nagram 作者所有。

## 免责

仅供个人学习与自用。请遵守所在平台的服务条款，因使用本插件产生的任何后果由使用者自行承担。