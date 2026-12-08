# 微博 Loon 插件

基于 RuCu6 的微博插件修改：去掉广告与会员皇冠、铁粉、博主等标识，保留认证 V（含红V/黄V等级）、正文与图片。

## 安装

```
https://raw.githubusercontent.com/GameSlave/MyLoonPlugins/main/weibo_forward_clean.lpx
```

**只需装这一个。** 此前的 `weibo_patch_l1.lpx`、`weibo_trial_l2.lpx`、`weibo_trial_v19plus.lpx` 已全部合并进本文件并从仓库删除，安装前请先停用或删除手机上的旧插件，避免重复触发。

## 功能

- 去广告：转发区、评论区、详情页、超话与话题页、首页/关注/个人主页信息流、发现页、搜索结果页、热搜列表、视频流商品橱窗与品牌话题广告。
- 清标识：白名单只保留 ID、昵称、头像、主页，另保留认证 V 及 `verified_type_ext`／`verified_level`／`user_credit`（缺了会把红V降级成黄V）。
- 清入口：评论、详情、信息流、视频、搜索页的 AI 浮标与「问智搜」；热搜「猜你想搜」；评论区「听微博」；详情页「解锁真爱粉徽章」赞赏条。
- 拦请求：QUIC（防 HTTP/3 绕过 MITM）、微博私有 HTTPDNS、AI 智搜预载、任务中心/金币/红包弹窗、开屏广告、广告与监播域名。

规则规模：**31 条 Rule + 28 条 Rewrite + 25 条 Script**。

## 文件

| 文件 | 说明 |
| --- | --- |
| `weibo_forward_clean.lpx` | 插件本体（全量合并版，唯一需要安装的文件） |
| `weibo_comment_clean_v21.js` | 当前脚本，9 条 Script 规则共用 |
| `weibo_comment_clean_v19.js` | 历史基线，仅在需要回滚时使用 |

## 版本

- **v21**（2026-12-08）：清除视频流 `extend_info.darwin_tag_ad` 品牌话题广告钩子。
- **v20**：清除搜索页 `ads_hotword` 广告热词、视频流 `shopwindow_cards` / `ad_semantic_brand`。
- **v19**：基础版，转发白名单 + 认证 V 保留。

## 已知限制

- 图片详情页图片下方的「微信／朋友圈／QQ／保存图片」图标由 App 本地渲染，抓包中不存在对应字段，改包无法移除。
- 底栏「视频」tab 同为客户端固定入口，插件无法隐藏。
- 未实现：默认进关注、频道锁定、热搜单列、微博轻享版极简开关。

## 说明

感谢 RuCu6、zmqcherish、fmz200。仅为满足个人需求而修改，非官方作品；微博接口变动可能导致失效。如有不妥，联系后立即删除。历史版本见 Git 提交记录。
