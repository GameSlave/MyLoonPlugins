# LOFTER 去广告 + 去入口 + 精简「我的」页（Loon）

基于 2026-12-12 三次 LOFTER iOS 8.3.78 抓包（245 + 549 + 99 条请求）分析后编写。
核心结论有三条，且与常识不同：

1. **开屏广告不是一条接口，而是一份配置。** `ad.lofter.com/v1.1/yitou/madr_conf` 会把
   6 个广告 SDK（穿山甲、网易自有、众点、倍孜、优量汇、csjBidding）的 **75 个 STARTUP 开屏广告位**
   下发给客户端，创意由各 SDK 自己拉取，不经过 LOFTER 的接口。只挡拉取接口挡不住穿山甲的开屏，
   **必须把这 75 个 STARTUP 广告位从配置里摘掉**。
2. **首页与「我的」页的入口都是配置下发**：`meInfo.api` 下发「我的」页 19 个入口，
   `tabConfig.api` 下发首页 8 个频道（含「破次元」），`usercounts.api` / `configs.api` 下发
   `pveEntry` 悬浮入口。按字段裁剪即可，不需要逐个页面去屏蔽。
3. **「书城」其实是一个 H5**：底栏「书城」tab 的 `contentUrl` 是
   `www.lofter.com/front/membership/store-vip`（会员商城），页面标题正是「精选专区」。
   页内的会员卡片由前端 bundle 渲染，接口里没有对应字段，只能在页面层隐藏。

## 文件

| 文件 | 作用 |
| --- | --- |
| `lofter_ads.lpx` | Loon 插件本体（`[Rule]` 2 条 + `[Script]` 8 条 + `[MITM]`，含 `#!icon` 官方图标） |
| `lofter_startup_conf.js` | 广告配置：摘掉全部 STARTUP 开屏广告位（**开屏的根本解法**） |
| `lofter_ad_block.js` | 广告拉取接口（含开屏预加载 `madr_pre`）返回「无填充」结构 |
| `lofter_tab_config.js` | 首页频道栏：摘掉「破次元」频道 |
| `lofter_pve_entry.js` | 首页悬浮入口：`usercounts.api` / `configs.api` 的 `pveEntry` 置空 |
| `lofter_store_vip_clean.js` | 书城「精选专区」H5：隐藏「精选专区会员」卡片 |
| `lofter_mine_slim.js` | 「我的」页：入口白名单 + 去运营卡片与促销条 |
| `lofter_pve_splash.js` | 纸片人（PVE）首页开屏视频置为已过期 |
| `README.md` | 本说明 |

回放验证（脚本在仓库外的本地 `.workbuddy/loft/` 下）：

```
node .workbuddy/loft/replay.js       # 前两份抓包 + lpx 静态校验，325 项
node .workbuddy/loft/check354.js     # 第三份抓包（入口裁剪），26 项
node .workbuddy/loft/check_store.js  # 精选专区注入，12 项
```

## 一、开屏广告（STARTUP）

`POST/GET ad.lofter.com/v1.1/yitou/madr_conf` 的 `response` 是全量广告配置。抓包实测：

- `locations` 共 **73** 个广告位，其中 `STARTUP / 1` 一条，`descr="开机"`，
  `ext` 含 `timeoutMsOfBoot:3500`、`timeoutMsOfWake:3500`、`spreadContinueSecond:5`、`showCountdown:1`、`openForbidBack:true`。
- 各 SDK 配置里的 STARTUP 广告位数量：

| 字段 | adSource | STARTUP 位 | 说明 |
| --- | --- | --- | --- |
| `csjSdk` | 1016 | **65** | 穿山甲，开屏主力，创意由 SDK 自行拉取 |
| `ylhSdk` | 1018 | 1 | 优量汇 |
| `zySdk` | 1028 | 3 | 众点 |
| `beiziSdk` | 1022 | 2 | 倍孜 |
| `csjBidding` | 1036 | 2 | 穿山甲竞价（另有信息流/奖励视频位） |
| `msSdk` | 1027 | 1 | 网易自有 msSdk，slotId 1043611 |
| `ubixSdk` | 1033 | 0 | — |

脚本把 `categories[]` 与 `locations[]` 中 `category == "STARTUP"` 的条目**全部删除**，
其余广告位（奖励视频 38、信息流 7、搜索原生、热榜、权益中心等）逐项保留。
实测效果：配置 31,534 → 24,708 字节；`csjSdk 65→0`、`zySdk 3→0`、`beiziSdk 2→0`、
`ylhSdk 38→37`、`csjBidding 12→10`、`msSdk 1→0`；`locations 73→72`。

> 为什么要改配置而不是只改响应：`madrs_sdk` 的响应里有 **32 条** `category=STARTUP, ad_source=1016`
> 的条目，但 `cover_url`/`video_url`/`res_url` 全是空的——它们只是「穿山甲广告位凭据」，
> 创意由穿山甲 SDK 直接向字节服务器要。把拉取响应置空，穿山甲那一路仍会出开屏。
> 摘掉 STARTUP 广告位后，客户端根本不会注册开屏位。

### 开屏的第二路：直客素材

`madrs_api` 的 STARTUP 响应里 `ad_source=1017` 的那条是**有真实素材**的直客广告
（`侦探，欢迎回到白银城！`，素材在 `iadmusicmat.music.126.net` / `iadmat.nosdn.127.net`），
`madr_pre`（开屏预加载）也下发 1 条完整创意。这两路走 LOFTER 自己的接口，
由 `lofter_ad_block.js` 返回空数组挡住。**所以开屏是配置层 + 响应层双保险。**

## 二、其它广告位

| category | location | 位置 | 处理 |
| --- | --- | --- | --- |
| `GLOBAL` | `10000` | 全局吸边（**不是开屏**，第一次抓包时误判） | 响应置空 |
| `EXPLOREBANNER` | `10006` | 发现页-领域 Banner | 响应置空 |
| `EXPLOREFEEDNATIVE` | `10001` `10002` `10010` `10011` `10017` `10024` | 发现页推荐流原生广告 | 响应置空 |
| `MYENTRANCE` | `10001`–`10005` | 我的-栏目 1/2/3、中部 Banner、底部 Banner | 配置里 5 个位，当前无 SDK 注册（不出广告）；如需彻底关掉，把 `MYENTRANCE` 加进 `DROP_CATEGORIES` |

广告拉取接口共 4 条，全部返回「无填充」（服务端本来的正常分支，第一次抓包 10 次里 7 次就是空数组）：

```
POST ad.lofter.com/v1.1/yitou/madrs       常规填充
POST ad.lofter.com/v1.1/yitou/madrs_sdk   多 SDK 竞价位
POST ad.lofter.com/v1.1/yitou/madrs_api   直客/自有填充
POST ad.lofter.com/v1.1/yitou/madr_pre    开屏预加载（STARTUP/1）
```

监测类（不参与下发，`[Rule]` 直接丢）：`ad.mh.163.com/m/e`（易转曝光，2 字节）、
`mam.netease.com/open/api/metric/data/upload/v3`（MAM 指标，单次最大 344 KB）。

## 三、首页「破次元」恋人入口

第三份抓包（99 条）确认入口有**两个来源**，都摘掉才算干净：

**1. 首页频道栏** —— `GET api.lofter.com/v1.1/tabConfig.api`

`response.squareTabList` 共 8 个频道，第 6 个就是「破次元」：

| id | tab | type | url |
| --- | --- | --- | --- |
| 1 | 广场 | 0 | 空 |
| 2 | 视频 | 0 | 空 |
| 3 | 听书 | 0 | 空 |
| 7 | 漫画 | 3 | 空 |
| 4 | 连载 | 0 | 空 |
| **8** | **破次元** | 1 | `…/spread/html/activities/pve-boyfriends/home-tab` |
| 5 | 模拟器 | 1 | `…/virtual-lover-frontend/rn/vcharacter/chatPlayPlaza` |
| 6 | 剧场 | 1 | `…/front/game/novel/home` |

`lofter_tab_config.js` 删除 `tab == "破次元"` 的条目，并用 url 含 `pve-boyfriends` 兜底，
实测 8 → 7，其余 7 条逐字节不变。想连「模拟器」「剧场」一起去掉，把 `DROP_TABS` 补上即可。

**2. 首页悬浮入口** —— `pveEntry`

| 接口 | pveEntry.type | clickUrl | 附加素材 |
| --- | --- | --- | --- |
| `usercounts.api` | 3 | `…/pve-boyfriends/home` | `textIcon=virtual_lover_title_home_page.png`、`lottieUrl=bubble.json` |
| `configs.api` | 0 | `…/pve-boyfriends/home/?…&source=main` | — |
| `meInfo.api` | 3 | 同上（「我的」页） | 旧版 `lofter_mine_slim.js` 已处理 |

第三份抓包里的网络埋点（`yaolu.yuedu.163.com/statistics/log/track`）解码后，
`pageTitle` 正是「破次元恋人」、`currentUrl` 是 `pve-boyfriends/home`，可据此确认点击的就是这个 H5。

`lofter_pve_entry.js` 只在这两个接口的 `pveEntry.clickUrl` 含 `pve-boyfriends` 时置 `null`，
不做无条件删除——官方哪天把该字段复用作别的入口也不会误伤。

## 四、书城「精选专区」会员入口

先纠正一个容易误判的点：**底栏「书城」不是原生页面，而是一个 H5。**
`usercounts.api` 的 `dynamicTab3` 写着 `name="书城"`，但 `contentUrl` 是
`https://www.lofter.com/front/membership/store-vip?njb_navigator=false&scene=app`，
图标是 `icon_tabbar_member_*`；该地址返回的 HTML 的 `<title>` 就是「精选专区」。

也就是说：**书城 = 精选专区 = 会员商城**。页面自身的推荐流与榜单由这个 H5 用 Ajax 拉：

```
GET api.lofter.com/recommend/bookStoreFeedRecV2.json?tab=&count=0&vipTime=0…   origin/referer 都是 store-vip
GET api.lofter.com/newapi/bookstore/rank/home?_=…                            热度榜/新作榜/解锁榜
```

这两条响应里**没有任何会员字段**（逐字搜索 `会员` / `vip` / `精选` 全部零命中），
会员入口是前端 bundle 里写死的一张卡片：

```js
// lofter-client-wallet/src/applications/membership/store-vip/home.<hash>.js
div.card > [ 图标,
  div > [ div > span「精选专区会员」,
          div > (openStatus ? 「专区会员 … 到期」 : 「10万+精选文章会员畅读」) ],
  div > 按钮(跳到 /front/membership/store-vip/purchase) ]
```

因此**改接口改不掉它**，只能改页面。页面 HTML 是 React SSR 的空壳（`<div id="application">`），
且没有 CSP，所以 `lofter_store_vip_clean.js` 的做法是：在 `</head>` 前注入一段脚本，
按文案「精选专区会员」定位叶子节点，向上找 3 层拿到卡片根节点，`display:none !important`。
只隐藏、不删节点，避免破坏 React 的 diff；`MutationObserver` + 20 次 500ms 轮询双保险，
路由切换或重新挂载后会再隐藏一次。向上找的守卫是「祖先文本 > 120 字」或「子元素 > 4 个」就停手，
保证不会误伤下方的榜单与推荐流。

> 这条规则需要 MITM 覆盖 `www.lofter.com`（`[MITM]` 已加）。这也是唯一一条依赖页面文案的规则：
> 官方改文案（不再是「精选专区会员」）时脚本会自动失效，届时改脚本里的 `T` 常量即可。

## 五、精简「我的」

`POST api.lofter.com/v1.1/meInfo.api` 在进入「我的」时调用一次，`response.myApps` 19 个入口：

> 每日福利 / 虚拟恋人 / 约稿吃谷 / 装扮中心 / 模拟器 / 创作者中心 / 提问箱 / 草稿箱 /
> 礼物背包 / 我的钱包 / 活动中心 / 合伙人 / 游戏中心 / 神游 / 互动剧场 / 绘旅人 /
> 网易乐谷 / 帮助与投诉 / 好礼兑换

脚本按 `KEEP_TITLES` 白名单裁剪，默认保留 5 个：**创作者中心、提问箱、草稿箱、我的钱包、帮助与投诉**。
同时关闭：`gameOpen`/`iosGameOpen`（页内游戏横幅 + `gameImage`）、`pveEntry`（虚拟恋人消息卡片，
`cardType=3`）、`fuliInfo`、`myWallet.notices`（钱包促销条「糖果券限时免费领」）。
保留 `blogInfo`（关注/喜欢/投稿数）、`userScore`、`creator`、钱包余额、`kefuOpen`。
实测：`myApps 19→5`，报文 7,960 → 3,791 字节。想改保留清单，直接编辑脚本顶部的 `KEEP_TITLES`。

## 六、纸片人（PVE）开屏视频

`api.lofter.com/tango/config/list/pub` 返回「键 → JSON 字符串」配置，其中
`pve.splash` 含 `videoUrl=…/liyan_faststart.mp4`。脚本把 `startTime/endTime` 置 0、`videoUrl` 置空，
字段结构保留，客户端按时间判断即不播放。同批的 `aggregation.entry`（纸片人首页三张运营图）不动。

## 安装

1. 把 7 个 `.js` 放到 `lofter_ads.lpx` 里 `script-path` 指向的仓库路径（`GameSlave/MyLoonPlugins` 根目录）。
2. Loon → 配置 → 插件 → 添加，粘贴 `lofter_ads.lpx` 的 raw 地址。
3. 插件列表点「更新」，确认 MITM 含 `ad.lofter.com, api.lofter.com, www.lofter.com`，证书已信任。
4. 杀掉 LOFTER 进程冷启动：第一次启动若仍见开屏，是客户端本地广告缓存（`cacheSize:5`）里
   旧的开屏素材，第二次冷启动即消失。
5. 核对四处：首页频道栏无「破次元」、首页无虚拟恋人悬浮入口、「我的」页入口为 5 个、
   书城「精选专区」顶部无会员卡片。

### 插件头（精简版）

```
#!name=LOFTER
#!desc=去开屏与信息流广告，精简「我的」页和破次元、精选专区入口。
#!author=SlackOff[https://github.com/GameSlave]
#!icon=https://imglf0.lf127.net/…/…?imageView      # 官网 apple-touch-icon（114×114 PNG）
#!date=2026-12-12 16:40
#!loon_version=3.5.1(978)
```

- 图标取自 LOFTER 官网 `<link rel="apple-touch-icon">`（`imglf0.lf127.net`，官方 CDN，
  无 Referer 亦可直取，`content-type: image/png`）。站点另有两个 57×57 / 72×72 的版本，
  这里用 114×114 以免列表里发虚。
- 之所以只保留 `#!name/desc/author/icon/date/loon_version` 六个字段：Loon 的插件详情页
  会原样展示这些头字段，长篇「抓包依据」写在文件里只会把详情页撑满。所有分析内容已收录
  在本 README，插件体内只留一行指向文档的注释。

## 注意

- **开屏脚本要生效，`madr_conf` 必须能 MITM 成功**（Loon 证书信任 + 插件启用）。若配置改写未生效，
  表现就是「发现页干净但开屏还在」——此时先检查 Loon 日志里 `LOFTER 开屏位已摘除` 有无打印。
- **精选专区脚本要生效，`www.lofter.com` 必须能 MITM**。若书城顶部会员卡片还在，
  先看 Loon 日志里 `已注入会员卡片隐藏脚本` 有没有打印；有打印但卡片仍在，多半是官方改了文案。
- 穿山甲 SDK 若在 App 里硬编码了开屏位（不读配置），配置摘除也只能减少、不能归零；
  要彻底屏蔽需封 `*.pangle*.com`，代价是可能影响其它 App 的激励视频，本插件不做。
- TapADN（`adn.tapapis.cn/bid/adn_sdk/api_v2`）的响应是 `content-encoding: tap_cryptor` 加密体，
  **无法改写**，所以本插件不对它做任何断言；本次抓包中它的竞价请求均以 `tap_dsp_track/lose` 失败告终，
  未观察到它向 LOFTER 供开屏。若你实测见到 TapADN 的开屏，再加 `DOMAIN-SUFFIX, adn.tapapis.cn, REJECT`。
- 匹配用路径前缀：`/v1.1/yitou/(?:madrs|madr_pre)` 覆盖 `madrs` / `madrs_sdk` / `madrs_api` 及后续 `madrs_*` 变体；
  `madr_conf` 单独一条（响应结构不同，不能套用无填充结构）。
- 「我的」页入口按 **标题** 匹配。LOFTER 改标题文案时白名单会失配（入口全部被裁掉），
  到时在 `KEEP_TITLES` 里改成新文案即可；也可改用 `id`（如创作者中心 `146601`）。
- 「破次元」同样用标题 + url 双条件匹配，官方只改标题时 url 兜底仍然生效。
- 仍未覆盖「首页关注/推荐」时间线（三次抓包都没进首页信息流），若首页有广告需补抓后再加规则。
