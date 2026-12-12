# LOFTER 去广告 + 精简「我的」页（Loon）

基于 2026-12-12 两次 LOFTER iOS 8.3.78 全量抓包（245 + 549 条请求）分析后编写。
核心结论有两条，且与常识不同：

1. **开屏广告不是一条接口，而是一份配置。** `ad.lofter.com/v1.1/yitou/madr_conf` 会把
   6 个广告 SDK（穿山甲、网易自有、众点、倍孜、优量汇、csjBidding）的 **75 个 STARTUP 开屏广告位**
   下发给客户端，创意由各 SDK 自己拉取，不经过 LOFTER 的接口。只挡拉取接口挡不住穿山甲的开屏，
   **必须把这 75 个 STARTUP 广告位从配置里摘掉**。
2. **「我的」页由单个接口一次性下发**（`api.lofter.com/v1.1/meInfo.api`），19 个入口全在里面，
   按标题白名单裁剪即可，不需要逐个页面去屏蔽。

## 文件

| 文件 | 作用 |
| --- | --- |
| `lofter_ads.lpx` | Loon 插件本体（`[Rule]` 2 条 + `[Script]` 4 条 + `[MITM]`） |
| `lofter_startup_conf.js` | 广告配置：摘掉全部 STARTUP 开屏广告位（**开屏的根本解法**） |
| `lofter_ad_block.js` | 广告拉取接口（含开屏预加载 `madr_pre`）返回「无填充」结构 |
| `lofter_mine_slim.js` | 「我的」页：入口白名单 + 去运营卡片与促销条 |
| `lofter_pve_splash.js` | 纸片人（PVE）首页开屏视频置为已过期 |
| `README.md` | 本说明 |

回放验证：`.workbuddy/loft/replay.js`（两份抓包原文，306 项断言）
`node .workbuddy/loft/replay.js`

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

## 三、精简「我的」

`POST api.lofter.com/v1.1/meInfo.api` 在进入「我的」时调用一次，`response.myApps` 19 个入口：

> 每日福利 / 虚拟恋人 / 约稿吃谷 / 装扮中心 / 模拟器 / 创作者中心 / 提问箱 / 草稿箱 /
> 礼物背包 / 我的钱包 / 活动中心 / 合伙人 / 游戏中心 / 神游 / 互动剧场 / 绘旅人 /
> 网易乐谷 / 帮助与投诉 / 好礼兑换

脚本按 `KEEP_TITLES` 白名单裁剪，默认保留 5 个：**创作者中心、提问箱、草稿箱、我的钱包、帮助与投诉**。
同时关闭：`gameOpen`/`iosGameOpen`（页内游戏横幅 + `gameImage`）、`pveEntry`（虚拟恋人消息卡片，
`cardType=3`）、`fuliInfo`、`myWallet.notices`（钱包促销条「糖果券限时免费领」）。
保留 `blogInfo`（关注/喜欢/投稿数）、`userScore`、`creator`、钱包余额、`kefuOpen`。
实测：`myApps 19→5`，报文 7,960 → 3,791 字节。想改保留清单，直接编辑脚本顶部的 `KEEP_TITLES`。

## 四、纸片人（PVE）开屏视频

`api.lofter.com/tango/config/list/pub` 返回「键 → JSON 字符串」配置，其中
`pve.splash` 含 `videoUrl=…/liyan_faststart.mp4`。脚本把 `startTime/endTime` 置 0、`videoUrl` 置空，
字段结构保留，客户端按时间判断即不播放。同批的 `aggregation.entry`（纸片人首页三张运营图）不动。

## 安装

1. 把 4 个 `.js` 放到 `lofter_ads.lpx` 里 `script-path` 指向的仓库路径（`GameSlave/MyLoonPlugins` 根目录）。
2. Loon → 配置 → 插件 → 添加，粘贴 `lofter_ads.lpx` 的 raw 地址。
3. 插件列表点「更新」，确认 MITM 含 `ad.lofter.com, api.lofter.com`，证书已信任。
4. 杀掉 LOFTER 进程冷启动：第一次启动若仍见开屏，是客户端本地广告缓存（`cacheSize:5`）里
   旧的开屏素材，第二次冷启动即消失。
5. 进「我的」页核对入口是否为 5 个，进发现页翻两屏确认无原生广告。

## 注意

- **改配置的脚本要生效，`madr_conf` 必须能 MITM 成功**（Loon 证书信任 + 插件启用）。若配置改写未生效，
  表现就是「发现页干净但开屏还在」——此时先检查 Loon 日志里 `LOFTER 开屏位已摘除` 有无打印。
- 穿山甲 SDK 若在 App 里硬编码了开屏位（不读配置），配置摘除也只能减少、不能归零；
  要彻底屏蔽需封 `*.pangle*.com`，代价是可能影响其它 App 的激励视频，本插件不做。
- TapADN（`adn.tapapis.cn/bid/adn_sdk/api_v2`）的响应是 `content-encoding: tap_cryptor` 加密体，
  **无法改写**，所以本插件不对它做任何断言；本次抓包中它的竞价请求均以 `tap_dsp_track/lose` 失败告终，
  未观察到它向 LOFTER 供开屏。若你实测见到 TapADN 的开屏，再加 `DOMAIN-SUFFIX, adn.tapapis.cn, REJECT`。
- 匹配用路径前缀：`/v1.1/yitou/(?:madrs|madr_pre)` 覆盖 `madrs` / `madrs_sdk` / `madrs_api` 及后续 `madrs_*` 变体；
  `madr_conf` 单独一条（响应结构不同，不能套用无填充结构）。
- 「我的」页入口按 **标题** 匹配。LOFTER 改标题文案时白名单会失配（入口全部被裁掉），
  到时在 `KEEP_TITLES` 里改成新文案即可；也可改用 `id`（如创作者中心 `146601`）。
- 本次仍未覆盖「首页关注/推荐」时间线（两次抓包都没进首页），若首页有广告需补抓后再加规则。
