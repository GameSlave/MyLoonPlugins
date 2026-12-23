// 微博插件回归测试 runner（零依赖，Node >= 14）
// 用法:
//   node tests/weibo/run.js                      # 跑 fixtures + 畸形 fuzz + corpus(如有)
//   node tests/weibo/run.js --script <path>      # 指定被测脚本（默认仓库根目录最高版本 weibo_comment_clean_v*.js）
//   node tests/weibo/run.js --prev <path>        # corpus 对比的上一版脚本（默认次高版本）
//   node tests/weibo/run.js --no-corpus          # 跳过 corpus
// 退出码: 全部通过 0，有失败 1。corpus 与上一版的 diff 只汇报、不判失败。
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const HERE = __dirname;
const ROOT = path.resolve(HERE, "..", "..");

function argVal(flag) {
  const i = process.argv.indexOf(flag);
  return i >= 0 ? process.argv[i + 1] : null;
}
function versionedScripts() {
  return fs.readdirSync(ROOT)
    .map((f) => { const m = f.match(/^weibo_comment_clean_v(\d+)\.js$/); return m ? { v: +m[1], file: path.join(ROOT, f) } : null; })
    .filter(Boolean).sort((a, b) => b.v - a.v);
}
const versions = versionedScripts();
const scriptPath = argVal("--script") ? path.resolve(argVal("--script")) : versions[0].file;
const prevPath = argVal("--prev") ? path.resolve(argVal("--prev")) : (versions[1] && versions[1].file);
const scriptSrc = fs.readFileSync(scriptPath, "utf8");

// 用 vm 模拟 Loon 全局 $request/$response/$done 跑一次脚本
function runScript(src, url, body, argument) {
  let done = null, err = null;
  const ctx = {
    console,
    $request: { url },
    $response: { body: typeof body === "string" ? body : JSON.stringify(body) },
    $done: (r) => { done = r || {}; },
  };
  if (argument !== undefined) ctx.$argument = argument;
  vm.createContext(ctx);
  try { vm.runInContext(src, ctx, { timeout: 5000 }); } catch (e) { err = e; }
  let out = null;
  if (done && typeof done.body === "string") {
    try { out = JSON.parse(done.body); } catch (e) { /* 输出非 JSON 时 out 保持 null */ }
  }
  return { done, err, out };
}

// 路径取值: "items[0].data.user.following" / "items.length"
function getPath(obj, p) {
  const parts = p.replace(/\[(\d+)\]/g, ".$1").split(".").filter(Boolean);
  let cur = obj;
  for (const part of parts) {
    if (cur === null || cur === undefined || typeof cur !== "object") return { found: false };
    if (!(part in cur)) return { found: false };
    cur = cur[part];
  }
  return { found: true, value: cur };
}

let pass = 0, fail = 0, assertCount = 0;
const failures = [];
function report(ok, name, detail) {
  if (ok) { pass++; console.log("PASS", name); }
  else { fail++; failures.push(name + (detail ? " — " + detail : "")); console.log("FAIL", name, detail ? "— " + detail : ""); }
}

// ---------- fixtures ----------
function runFixtures() {
  const dir = path.join(HERE, "fixtures");
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
  let cases = 0;
  for (const file of files) {
    const fx = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
    for (const c of fx.cases) {
      cases++;
      const name = `[${file}] ${c.name}`;
      const r = runScript(scriptSrc, c.url, c.body);
      const problems = [];
      if (r.err) problems.push("抛错: " + r.err.message);
      if (r.done === null) problems.push("未调用 $done");
      const exp = c.expect || {};
      if (exp.passthrough) {
        assertCount++;
        if (!(r.done && Object.keys(r.done).length === 0)) problems.push("期望 $done({}) 放行，实际 " + JSON.stringify(r.done).slice(0, 120));
      } else if (r.done !== null && !r.err) {
        if (r.out === null) problems.push("$done 未返回可解析的 body");
        for (const a of exp.assertions || []) {
          assertCount++;
          const got = getPath(r.out, a.path);
          if (a.absent && got.found) problems.push(`${a.path} 应不存在，实际 ${JSON.stringify(got.value).slice(0, 80)}`);
          if (a.exists && !got.found) problems.push(`${a.path} 应存在`);
          if ("eq" in a && JSON.stringify(got.value) !== JSON.stringify(a.eq))
            problems.push(`${a.path} 期望 ${JSON.stringify(a.eq)}，实际 ${JSON.stringify(got.value)}`);
        }
      }
      report(problems.length === 0, name, problems.join("; "));
    }
  }
  return cases;
}

// ---------- 畸形 fuzz: 所有分支 × 畸形结构，必须 $done 且不抛错 ----------
const BRANCH_URLS = [
  "/2/cardlist", "/2/comments/build_comments", "/2/container/asyn", "/2/flowlist", "/2/flowpage",
  "/2/profile/container_timeline", "/2/profile/dealatt", "/2/profile/me", "/2/profile/statuses/tab",
  "/2/profile/userinfo", "/2/remind/unread_count", "/2/search/finder", "/2/search/container_timeline",
  "/2/searchall", "/2/statuses/container_detail?x=1", "/2/statuses/comments_expand_child",
  "/2/statuses/container_detail_comment", "/2/statuses/container_timeline_hot",
  "/2/statuses/container_timeline?x=1", "/2/statuses/container_timeline_unread",
  "/2/statuses/container_timeline_topic?x=1", "/2/statuses/container_timeline_topicpage",
  "/2/video/home_channels", "/2/video/flow_stream", "/2/video/flow_video_list",
  "/2/video/tiny_stream_mid_detail", "/2/statuses/container_detail_forward", "/2/statuses/repost_timeline",
];
const MALFORMED = [
  {}, { cards: "x" }, { cards: [null, 42, { card_group: "x" }] },
  { datas: [null, { data: null }, { data: { user: "x" } }] },
  { items: [null, { data: null }, { data: { source: 123 } }, { category: "group", itemId: 12345 }] },
  { statuses: [null, { is_ad: 1 }] }, { data: { click: { modules: null } } },
  { items: "nope", statuses: "nope", datas: "nope", cards: { length: 2 } },
  { hot_reposts: "x", reposts: [null, { is_ads: true }, { id: 9 }] },
  { ext: { jieqian: 3 }, ext_new: { jieqian: { count: 2, text: "x" } } },
  { channelInfo: { channels: [null, { key: "band_channel", payload: "x" }] } },
  { header: { data: { items: [null, { category: "group", items: "x" }] } } },
];
function runFuzz() {
  let n = 0; const bad = [];
  for (const u of BRANCH_URLS) for (const b of MALFORMED) {
    n++;
    const r = runScript(scriptSrc, "https://api.weibo.cn" + u, JSON.parse(JSON.stringify(b)));
    if (r.err || r.done === null) bad.push(u + " " + JSON.stringify(b).slice(0, 60) + " " + (r.err ? r.err.message : "no $done"));
  }
  assertCount += n;
  report(bad.length === 0, `畸形 fuzz ${BRANCH_URLS.length} 分支 × ${MALFORMED.length} 结构 = ${n} 例`, bad.slice(0, 5).join("; "));
  return n;
}

// ---------- corpus: 真实抓包投放（gitignored），与上一版 diff 摘要 ----------
function runCorpus() {
  const dir = path.join(HERE, "corpus");
  if (!fs.existsSync(dir)) return 0;
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
  if (files.length === 0) { console.log("corpus: 空（投放方法见 README.md）"); return 0; }
  const prevSrc = prevPath && fs.existsSync(prevPath) ? fs.readFileSync(prevPath, "utf8") : null;
  let same = 0, changed = 0, errors = 0;
  const changedNames = [];
  for (const file of files) {
    let sample;
    try { sample = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")); }
    catch (e) { report(false, `[corpus] ${file}`, "JSON 解析失败: " + e.message); errors++; continue; }
    const url = sample.url || "";
    const body = sample.body !== undefined ? sample.body : sample.response;
    if (!url || body === undefined) { report(false, `[corpus] ${file}`, "缺少 url/body 字段"); errors++; continue; }
    const cur = runScript(scriptSrc, url, body);
    assertCount++;
    if (cur.err || cur.done === null) {
      report(false, `[corpus] ${file}`, cur.err ? "抛错: " + cur.err.message : "未调用 $done");
      errors++; continue;
    }
    if (prevSrc) {
      const prev = runScript(prevSrc, url, typeof body === "string" ? body : JSON.parse(JSON.stringify(body)));
      const curOut = cur.done.body || "";
      const prevOut = prev.err || prev.done === null ? "<prev-error>" : (prev.done.body || "");
      if (curOut === prevOut) same++;
      else { changed++; changedNames.push(file + (prevOut === "<prev-error>" ? "（上一版抛错/未 $done）" : "")); }
    }
  }
  console.log(`corpus: ${files.length} 条，当前版全部正常 $done: ${files.length - errors}，与上一版(${prevPath ? path.basename(prevPath) : "无"})输出相同 ${same}，不同 ${changed}`);
  if (changedNames.length) console.log("  输出不同的样本:\n   - " + changedNames.join("\n   - "));
  return files.length;
}

// ---------- v35 开关: 单独关掉时对应功能恢复、其他功能不受影响 ----------
function runSwitches() {
  const U = "https://api.weibo.cn";
  const globalBody = () => ({
    ai_search: true, ai_search_config: { x: 1 }, reward_info: {}, loyal_fans_guide_info: {},
    user: { id: 2, idstr: "2", screen_name: "甲", following: true, mbtype: 12, icons: [{ x: 1 }], badge: "b" },
    mblog: { promotion: { ad_source: "s", monitor_url: ["u"] }, menus: [
      { type: "mblog_menus_custom", mblog_menu_type: "ai_search_analysis", name: "问智搜" },
      { type: "link", title: "复制链接" } ] },
  });
  const cases = [
    ["开关 badge 关: 会员字段保留, AI/推广清理不受影响", U + "/2/unknown/endpoint", globalBody(), { badge: false },
      [["user.mbtype", 12], ["user.badge", "b"], ["ai_search", false], ["mblog.promotion", { monitor_url: [] }]]],
    ["开关 ai 关: AI 入口保留, reward 清理不受影响", U + "/2/unknown/endpoint", globalBody(), { ai: false },
      [["ai_search", true], ["ai_search_config", { x: 1 }], ["mblog.menus.length", 2], ["reward_info", undefined]]],
    ["开关 reward 关: 真爱粉条保留, AI 清理不受影响", U + "/2/unknown/endpoint", globalBody(), { reward: false },
      [["reward_info", {}], ["loyal_fans_guide_info", {}], ["ai_search", false]]],
    ["开关 listen 关: 听微博入口保留", U + "/2/statuses/container_detail?x=1",
      { voice: { voice_tags: ["男声"] }, audio_ability: 3, reward_info: {} }, { listen: false },
      [["voice.voice_tags.length", 1], ["audio_ability", 3], ["reward_info", undefined]]],
    ["开关 listen 开(默认): 听微博入口删除", U + "/2/statuses/container_detail?x=1",
      { voice: { voice_tags: ["男声"] }, audio_ability: 3 }, undefined,
      [["voice", undefined], ["audio_ability", 0]]],
    ["安全约束: 听微博含真实音频 URL 时不删", U + "/2/statuses/container_detail?x=1",
      { voice: { url: "https://example.com/a.mp3" } }, undefined,
      [["voice.url", "https://example.com/a.mp3"]]],
    ["开关 guess 关: 猜你想搜保留, 关注按钮清理不受影响", U + "/2/cardlist",
      { cards: [{ card_type: 17, title: "猜你想搜" }, { card_type: 9, mblog: { id: 1, buttons: [1] } }] }, { guess: false },
      [["cards.length", 2], ["cards[1].mblog.buttons", undefined]]],
    ["开关 unread 关: 营销红点保留", U + "/2/remind/unread_count",
      { ext: { jieqian: 3 }, ext_new: { jieqian: { count: 4, text: "借钱" } } }, { unread: false },
      [["ext.jieqian", 3], ["ext_new.jieqian.count", 4], ["ext_new.jieqian.text", "借钱"]]],
    ["开关 video 关: 视频频道/红包保留", U + "/2/video/home_channels",
      { channelInfo: { channels: [{ title: "播客" }, { title: "短剧" }, { title: "推荐" }] },
        loadedInfo: { redPacketInfo: { x: 1 } } }, { video: false },
      [["channelInfo.channels.length", 3], ["loadedInfo.redPacketInfo", { x: 1 }]]],
    ["$argument 字符串形式 badge=false 生效", U + "/2/unknown/endpoint", globalBody(), "badge=false&ai=true",
      [["user.mbtype", 12], ["ai_search", false]]],
    ["$argument 垃圾字符串(含裸%): 按全开且不抛错", U + "/2/unknown/endpoint", globalBody(), "%bad%",
      [["ai_search", false], ["user.mbtype", undefined]]],
    ["$argument 为 null: 按全开", U + "/2/unknown/endpoint", globalBody(), null,
      [["ai_search", false], ["user.mbtype", undefined]]],
  ];
  for (const [name, url, body, argument, checks] of cases) {
    const r = runScript(scriptSrc, url, body, argument);
    const problems = [];
    if (r.err) problems.push("抛错: " + r.err.message);
    if (r.done === null) problems.push("未调用 $done");
    for (const [path, eq] of checks) {
      assertCount++;
      const got = getPath(r.out, path);
      if (eq === undefined) { if (got.found) problems.push(`${path} 应不存在`); }
      else if (JSON.stringify(got.value) !== JSON.stringify(eq))
        problems.push(`${path} 期望 ${JSON.stringify(eq)}，实际 ${JSON.stringify(got.value)}`);
    }
    report(problems.length === 0, "[switch] " + name, problems.join("; "));
  }
  return cases.length;
}

console.log("被测脚本:", path.basename(scriptPath));
try { new vm.Script(scriptSrc); report(true, "语法检查"); }
catch (e) { report(false, "语法检查", e.message); }
const fixtureCases = runFixtures();
const switchCases = runSwitches();
const fuzzCases = runFuzz();
const corpusCases = process.argv.includes("--no-corpus") ? 0 : runCorpus();
console.log(`\n合计: fixtures ${fixtureCases} 例 + 开关 ${switchCases} 例 + fuzz ${fuzzCases} 例 + corpus ${corpusCases} 条，断言 ${assertCount} 条；通过 ${pass}，失败 ${fail}`);
if (failures.length) { console.log("失败清单:\n - " + failures.join("\n - ")); process.exitCode = 1; }
