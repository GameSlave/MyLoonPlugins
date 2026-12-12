# MyLoonPlugins

个人自用的 [Loon](https://loon.com.cn) 插件集合，目前收录两个：**微博**、**LOFTER**。
两个插件都不依赖第三方仓库，全部脚本镜像在本仓库根目录，上游删库不影响使用。

非官方作品，仅覆盖本人实测可见的广告位与入口；微博、LOFTER 客户端改版后可能失效。

## 插件一览

| 插件 | 用途 | 本体 | 规则构成 | 文档 |
| --- | --- | --- | --- | --- |
| 微博 | 去广告、清会员与身份标识、清 AI 入口与营销红点 | `weibo_forward_clean.lpx` | 域名拦截 27 + 请求改写 24 + 脚本 28 = 79 | 本文「微博」 |
| LOFTER | 去开屏与信息流广告、精简「我的」页、摘「破次元」「精选专区」入口 | `lofter_ads.lpx` | 域名拦截 2 + 脚本 8 = 10 | [`LOFTER-README.md`](LOFTER-README.md) |

## 安装

两插件步骤一致：

1. Loon → 配置 → 插件 → 添加，粘贴对应 `.lpx` 的 raw 地址：

   ```
   微博    https://raw.githubusercontent.com/GameSlave/MyLoonPlugins/main/weibo_forward_clean.lpx
   LOFTER  https://raw.githubusercontent.com/GameSlave/MyLoonPlugins/main/lofter_ads.lpx
   ```

2. 在插件列表点一次「更新」。本仓库改动频繁，首次添加后建议手动更新，避开 raw 缓存。
3. 确认 MITM hostname 已覆盖并已信任证书：

   | 插件 | MITM hostname |
   | --- | --- |
   | 微博 | `*.weibo.cn, *.weibo.com, weibo.com` |
   | LOFTER | `ad.lofter.com, api.lofter.com, www.lofter.com` |

4. 杀掉 App 进程冷启动。LOFTER 第一次冷启动若仍有开屏，是客户端本地素材缓存（`cacheSize:5`），第二次即消失。
5. 看 Loon 日志确认脚本命中；无日志多半是 MITM 未生效，而不是脚本失效。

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

去开屏与信息流广告、精简「我的」页 19 个入口为 5 个、摘掉首页「破次元」恋人频道与悬浮入口、隐藏书城「精选专区」会员卡片。

三条与常识不同的结论，写在 [`LOFTER-README.md`](LOFTER-README.md)：

1. 开屏不是一条接口，而是一份配置——必须从 `madr_conf` 里摘掉 75 个 STARTUP 广告位，只挡拉取接口挡不住穿山甲。
2. 首页与「我的」页的入口都由配置下发，按字段裁剪即可，不必逐页屏蔽。
3. 底栏「书城」实为会员商城 H5，会员卡片由前端 bundle 渲染，接口里没有对应字段，只能页面层隐藏。

抓包依据、接口清单、字段级效果与逐条注意事项都在该文档内，此处不重复。

## 仓库约定

- 插件本体 `.lpx` 与脚本平铺在根目录，`.lpx` 用完整 raw 地址引用，不用相对路径。
- 改脚本必须换文件名（带版本号），以规避 Loon 对远程脚本的缓存；`lpx` 同步改引用。
- 上线顺序固定：**先传新脚本，再把 `lpx` 切过去**。`lpx` 先指向不存在的文件，Loon 会立刻报资源异常。
- 改动后用 blob SHA 与本地 `git hash-object` 逐字节核对，不靠文件大小判断。
- `#!date` 精确到分；`#!name`／`#!desc` 沿用原作者原文。

## 致谢

微博插件源自 RuCu6、zmqcherish，部分脚本镜像自 fmz200 的 `wool_scripts`。感谢三位的原始工作。

## 免责

仅供个人学习与自用。请遵守所在平台的服务条款，因使用本插件产生的任何后果由使用者自行承担。
