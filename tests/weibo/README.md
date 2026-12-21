# 微博插件回归测试

`weibo_comment_clean_v*.js` 的本地回归测试：Node `vm` 模拟 Loon 的 `$request` / `$response` / `$done`，
零依赖，不需要 `npm install`。开屏广告由 `rucu6_weibo.js` 负责，不在本测试范围。

## 怎么跑

```bash
node tests/weibo/run.js            # fixtures + 畸形 fuzz + corpus（如有）
node tests/weibo/run.js --no-corpus
node tests/weibo/run.js --script weibo_comment_clean_v32.js   # 指定被测脚本
node tests/weibo/run.js --prev weibo_comment_clean_v31.js     # 指定 corpus 对比的上一版
```

默认被测脚本 = 仓库根目录版本号最高的 `weibo_comment_clean_v*.js`，对比版 = 次高版本。
退出码：全过 0，有失败 1。

三部分：

1. **fixtures/** 合成样本（入库）：覆盖信息流、评论、详情、搜索、视频、个人主页、未读红点等
   v33 全部接口分支，断言广告被滤、徽章窄口径（`icon/tag/level/credit` 保留）、`following` 保留、
   `is_ad/is_ads` 识别、畸形输入不抛错且 `$done`、非 JSON 放行等。
2. **畸形 fuzz**（runner 内置）：全部 28 个分支 URL × 12 种畸形结构，断言永不抛错、必调 `$done`。
3. **corpus/** 真实抓包语料（**不入库**，见下）：逐条跑当前版（抛错/未 `$done` 判失败），
   并与上一版输出做 diff 摘要（相同/不同条数 + 不同样本清单；diff 本身不判失败，人工确认是否预期）。

## 怎么加合成样本

在 `fixtures/` 任一 JSON 文件的 `cases` 数组里加一项（或新建文件，runner 自动发现）：

```json
{
  "name": "用例名",
  "url": "https://api.weibo.cn/2/comments/build_comments",
  "body": { "datas": [] },
  "expect": {
    "assertions": [
      { "path": "datas.length", "eq": 0 },
      { "path": "datas[0].data.user.mbtype", "absent": true },
      { "path": "datas[0].data.user.following", "eq": true },
      { "path": "datas[0].data.voice", "exists": true }
    ]
  }
}
```

- `body` 可以是对象（自动 JSON.stringify）或原始字符串（测非 JSON 放行时用）。
- 期望放行（`$done({})`）时写 `"expect": { "passthrough": true }`。
- `path` 支持 `a.b[0].c` 与 `.length`；断言类型：`eq`（深比较）、`absent`、`exists`。
- 样本只放合成/脱敏数据，不要把真实抓包粘进 fixtures。

## 怎么投放真实语料（263 条抓包）

把每条抓包存成一个 JSON 文件放进 `tests/weibo/corpus/`，格式：

```json
{ "url": "https://api.weibo.cn/2/statuses/container_timeline?...", "body": "<响应体原文字符串>" }
```

- `body` 推荐放响应体**原文字符串**（最贴近真机）；放解析后的对象也可以。
- 文件名随意，建议带接口名便于看 diff 清单，如 `container_timeline_001.json`。
- `corpus/*.json` 已被 `tests/weibo/.gitignore` 忽略，**真实抓包含个人数据，绝不入库**；
  提交前可用 `git status` 确认 corpus 样本没有出现在待提交列表里。
- 投放后直接 `node tests/weibo/run.js`：会汇报当前版是否全部正常 `$done`，
  以及与上一版输出相同/不同的条数。发新版时预期 diff 包括：`icon/tag/level/credit` 与
  `following` 被保留、`is_ad/is_ads` 广告被多滤等有意变更，逐条核对不同清单即可。

## 发版前流程

1. 改脚本，升版本号（如 `weibo_comment_clean_v34.js`），同步 lpx 引用与 `#!date`（须含具体时间）。
2. `node tests/weibo/run.js` 全绿（corpus 已投放时一并看 diff 摘要，确认差异都是预期变更）。
3. 新发现的 bug 先补一条 fixture 复现，再修脚本，直到变绿。
4. 真机更新插件验证：信息流、评论、详情、搜索、视频、个人主页。
