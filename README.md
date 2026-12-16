# MyLoonPlugins

个人自用的 [Loon](https://loon.com.cn) 插件集合，目前收录三个：**微博**、**LOFTER**、**Telegram 重定向**。
三个插件都不依赖第三方仓库，全部脚本镜像在本仓库根目录（`telegram_to_nagram.lpx` 为纯规则，无脚本），上游删库不影响使用。

非官方作品，仅覆盖本人实测可见的广告位与入口；微博、LOFTER 客户端改版后可能失效。

## 插件一览

| 插件 | 用途 | 本体 | 规则构成 | 文档 |
| --- | --- | --- | --- | --- |
| 微博 | 去广告、清会员与身份标识、清 AI 入口与营销红点 | `weibo_forward_clean.lpx` | 域名拦截 27 + 请求改写 24 + 脚本 28 = 79 | 本文「微博」 |
| LOFTER | 去开屏与信息流广告、去「破次元」「精选专区」入口、精简「我的」页、补位书城失效接口 | `lofter_ads.lpx` | 域名拦截 2 + 脚本 9 = 11 | 本文「LOFTER」 |
| Telegram 重定向 | 把 t.me 等 Telegram 链接 302 到 `nagram://` 深链，始终由 Nagram 打开 | `telegram_to_nagram.lpx` | 请求重定向 24（无脚本） | 本文「Telegram 重定向」 |

## 安装

三插件步骤一致：

1. Loon → 配置 → 插件 → 添加，粘贴对应 `.lpx` 的 raw 地址：

   ```
   微博             https://raw.githubusercontent.com/GameSlave/MyLoonPlugins/main/weibo_forward_clean.lpx
   LOFTER           https://raw.githubusercontent.com/GameSlave/MyLoonPlugins/main/lofter_ads.lpx
   Telegram 重定向  https://raw.githubusercontent.com/GameSlave/MyLoonPlugins/main/telegram_to_nagram.lpx
   ```

2. 在插件列表点一次「更新」。本仓库改动频繁，首次添加后建议手动更新，避开 raw 缓存。
3. 确认 MITM hostname 已覆盖并已信任证书：

   | 插件 | MITM hostname |
   | --- | --- |
   | 微博 | `*.weibo.cn, *.weibo.com, weibo.com` |
   | LOFTER | `ad.lofter.com, api.lofter.com, www.lofter.com` |
   | Telegram 重定向 | `t.me, telegram.me, telegram.dog, www.t.me, www.telegram.me, www.telegram.dog` |

4. 杀掉 App 进程冷启动。LOFTER 第一次冷启动若仍有开屏，是客户端本地素材缓存（`cacheSize:5`），第二次即消失。
5. 看 Loon 日志确认规则命中；无日志多半是 MITM 未生效，而不是规则失效。

## 微博

基于 [RuCu6](https://github.com/RuCu6) 的微博插件修改：去广告、清会员与身份标识，**保留认证 V 与正文图片**。

### 效果

| 模块 | 处理 | 表现 |
| --- | --- | --- |
| 广告 | 开屏、信息流、评论区、转发区、详情页、超话、发现页、搜索页、视频流、消息页、任务中心 | 广告位不出现；`promotion`／`tail_incentives`／`ad_info` 等追踪字段一并清掉 |
| 会员标识 | 全接口窄口径删会员字段：`mbtype`／`mbrank`／`svip`／`vvip`／`vip_*`／`badge*`／`icons`／`member*`／`cardid`，以及昵称后缀 `screen_name_suffix*` | 昵称旁的皇冠、铁粉、博主标识消失；`level`／`tag`／`icon`／`credit` 不动（属账号等级与信用，删了误伤）；`verified_*`、`user_credit` 保留（缺了红 V 会降黄 V） |
| AI 入口 | 「问智搜」浮标、「猜你想搜」、「听微博」、「解锁真爱粉徽章」、智搜预载 | 各页面浮标与入口消失 |
| 营销红点 | 超话未读、红包、卡券、积分、签到任务 | 归零；`notification`、`card_background`、`video_airbubbles` 属正常提醒，保留 |
| 视频页 | 频道只留「推荐」，清红包与右上角入口 | 频道栏收缩，红包弹窗不再出现 |

### 文件

| 文件 | 说明 |
| --- | --- |
| `weibo_forward_clean.lpx` | 插件本体，79 条规则（域名拦截 27 + 请求改写 24 + 脚本 28） |
| `weibo_comment_clean_v25.js` | 主脚本：去广告、清标识、清 AI 入口与红点（本仓库维护） |
| `rucu6_weibo.js` | 去广告辅助脚本，镜像自上游（原 `ifflagged/Romeo`） |
| `weibo_ads.js` | 转发区广告处理，镜像自上游（原 `fmz200/wool_scripts`） |
| `weibo_comment_clean_v24.js` | 上一版，留作回滚基线 |

28 条脚本规则全部指向本仓库，无外部依赖。

### 版本

当前 **v25**（2026-12-11）。相对 v24 修了两处会员标识漏点：搜索、视频、长文接口此前未走用户对象白名单，用户对象嵌在 `channelInfo.channels[].payload.items[]` 与 `items[].items[]` 等深层结构里；`/2/users/show` 此前无规则，且响应是裸用户对象。

回滚：把 `weibo_forward_clean.lpx` 中 12 处 `weibo_comment_clean_v25.js` 引用改回 `weibo_comment_clean_v24.js`，再更新插件。

### 已知边界

- 看图页图片下方的「微信／朋友圈／QQ／保存图片」图标是 App 本地渲染，抓包中无对应字段，插件不去也不打算去。
- 分享面板 `/2/client/sharetype` 试过裁剪，实测无可见变化，已整体撤回。该接口下发的配置不决定面板渲染项。
- `/2/client/abserver_list` 的 343 项 AB 开关可以批量关，但会牵连首页框架开关，风险过高，未采纳。
- 只针对 iOS 端实测；Android 接口差异未验证。

## LOFTER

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

## Telegram 重定向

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

## 致谢

微博插件源自 RuCu6、zmqcherish，部分脚本镜像自 fmz200 的 `wool_scripts`。感谢三位的原始工作。
`telegram_nagram_icon.png` 以 [NextAlone/Nagram-iOS](https://github.com/NextAlone/Nagram-iOS) 仓库的 Nagram Black 图标为底改色（蓝色 N），原图标版权归 Nagram 作者所有。

## 免责

仅供个人学习与自用。请遵守所在平台的服务条款，因使用本插件产生的任何后果由使用者自行承担。
