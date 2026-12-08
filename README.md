# 微博 Loon 插件

基于 RuCu6 的微博插件修改：去掉广告与会员皇冠、铁粉、博主等标识，保留认证 V（含红V/黄V等级）、正文与图片。

## 功能

- 去广告：转发区、评论区、详情页、超话与话题页、首页/关注/个人主页信息流、发现页、搜索结果页、视频页。
- 清标识：白名单只保留 ID、昵称、头像、主页，另保留认证 V 及 `verified_type_ext`／`verified_level`／`user_credit`（缺了会把红V降级成黄V）。
- 清入口：评论、详情、信息流、视频、搜索页的 AI 浮标与「问智搜」；热搜「猜你想搜」；评论区「听微博」；详情页「解锁真爱粉徽章」赞赏条。
- 清红点：未读数中的超话未读、红包、卡券、积分、借欠款等营销红点归零，真实消息未读保留。
- 视频页：频道只留「推荐」，清空视频红包与右上角入口按钮。
- 去推广：清除带广告特征的 `promotion` 落地页，以及 `tail_incentives`、`ad_info`。

## 文件

| 文件 | 大小 | 说明 |
| --- | --- | --- |
| `weibo_forward_clean.lpx` | 13.6 KB | 插件本体，51 条规则（拦截 24 + 脚本 27），其中 11 条脚本规则指向本仓库脚本 |
| `weibo_comment_clean_v24.js` | 64.6 KB | 当前使用的脚本 |
| `weibo_comment_clean_v22.js` | 80.9 KB | 上一版，保留作回滚与回归基线 |

## v24：精简

v24 与 v22 在行为上完全一致，只删冗余，未新增或修改任何过滤逻辑。

- 删除 17 个死分支：这些接口在插件里已由 `rucu6_weibo.js` / `weibo_ads.js` 接管，本脚本的对应分支永远不会执行（`push/active`、`statuses/extend`、`statuses/show`、`repost_timeline`、`full_screen_stream`、`tiny_stream_video_list`、`groups/allgroups/v2`、`page`、`direct_messages/user_list`、`messageflow/notice`、`client/publisher_list`、`checkin/show`、`shproxy/chaohua/discovery/searchactive`、`huati/discovery_home_bottom_channels`、`appicon/list`、`ad/preload`、`wbapplua`）。
- 删除仅被上述分支使用的 `itemMenusConfig` 配置表（29 行），折叠开屏专用包装层。
- 去重：`darwin_tag_ad` 交由全局 `stripDarwinTagAd` 统一处理；`isAd` 的 8 个分支判定合并为常量集合；去掉 `removeCommentBadges` 未使用的参数。
- 体积：80,853 → 64,608 字节（−20.1%），行数 2,055 → 1,658。

验证方式：以插件真实路由筛出会进入本脚本的抓包请求，v24 与 v22 输出逐字节一致（135/135），另附 51 项功能与幂等断言、52 项插件结构审计，全部通过。

## 已知限制

- 图片详情页图片下方的「微信／朋友圈／QQ／保存图片」图标由 App 本地渲染，抓包中不存在对应字段，改包无法移除。
- 底栏「视频」tab 为客户端固定入口，插件无法隐藏；视频页内的频道可以裁剪，但底栏图标仍在。
- 分享面板 `/2/client/sharetype` 的响应只有 `type` 与 `option`，没有名称或图标字段，无法确定 `type` 与实际渠道的对应关系，故不处理。按猜测裁剪会使面板缺项，已撤回。
- 未采用 `/2/client/abserver_list` 批量关闭 AB 开关的方案：一次改动 343 项会牵连首页框架配置，风险高于收益。

## 说明

感谢 RuCu6、zmqcherish、fmz200。仅为满足个人需求而修改，非官方作品；微博接口变动可能导致失效。如有不妥，联系后立即删除。历史版本见 Git 提交记录。
