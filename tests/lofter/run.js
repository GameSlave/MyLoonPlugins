// LOFTER 插件回归测试 runner（零依赖，Node >= 14）
// 用法: node tests/lofter/run.js
// 覆盖: lofter_mine_slim 白名单保留/零命中熔断/畸形 fail-open；
//       lofter_ads.lpx 脚本正则对目标 URL 命中、对子路径与前缀变体不命中。
// 退出码: 全部通过 0，有失败 1。
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..", "..");
let pass = 0, fail = 0;
function check(name, cond) {
  if (cond) { pass++; console.log("PASS " + name); }
  else { fail++; console.log("FAIL " + name); }
}

// ---- lofter_mine_slim ----
const slimSrc = fs.readFileSync(path.join(ROOT, "lofter_mine_slim.js"), "utf8");
function runSlim(body) {
  let done = null, calls = 0, err = null;
  const ctx = {
    console: { log() {} },
    $request: { url: "https://api.lofter.com/v1.1/meInfo.api" },
    $response: { body: typeof body === "string" ? body : JSON.stringify(body) },
    $done: (r) => { calls++; done = r || {}; },
  };
  vm.createContext(ctx);
  try { vm.runInContext(slimSrc, ctx, { timeout: 5000 }); } catch (e) { err = e; }
  return { done, calls, err };
}
const apps = (titles) => titles.map((t) => ({ title: t }));
const wrap = (myApps) => ({ response: { myApps, gameOpen: 1, pveEntry: {}, myWallet: { notices: [{ content: "x" }] } } });

// 正常保留
let r = runSlim(wrap(apps(["每日福利", "创作者中心", "提问箱", "草稿箱", "我的钱包", "帮助与投诉", "游戏中心"])));
let out = r.done && r.done.body ? JSON.parse(r.done.body) : null;
check("mine_slim 正常保留 5 入口", !r.err && r.calls === 1 && out
  && out.response.myApps.map((a) => a.title).join(",") === "创作者中心,提问箱,草稿箱,我的钱包,帮助与投诉"
  && out.response.gameOpen === 0 && out.response.pveEntry === null
  && out.response.myWallet.notices.length === 0);

// 部分命中不熔断
r = runSlim(wrap(apps(["每日福利", "草稿箱"])));
out = r.done && r.done.body ? JSON.parse(r.done.body) : null;
check("mine_slim 部分命中仍精简", !r.err && out && out.response.myApps.length === 1);

// 零命中熔断放行（官方改名场景）
r = runSlim(wrap(apps(["每日福利", "钱包", "创作者", "游戏中心"])));
check("mine_slim 零命中熔断放行原响应", !r.err && r.calls === 1 && r.done && !("body" in r.done));

// 空数组不熔断（本来就没入口，正常走清理）
r = runSlim(wrap([]));
out = r.done && r.done.body ? JSON.parse(r.done.body) : null;
check("mine_slim 空入口正常清理", !r.err && out && out.response.myApps.length === 0 && out.response.gameOpen === 0);

// 畸形 fail-open
for (const bad of ["", "not json", "null", "[]", "{}", '{"response":null}', '{"response":{"myApps":"x"}}']) {
  r = runSlim(bad);
  check("mine_slim 畸形放行: " + JSON.stringify(bad), !r.err && r.calls === 1 && r.done !== null);
}

// ---- lofter_ads.lpx 正则 ----
const lpx = fs.readFileSync(path.join(ROOT, "lofter_ads.lpx"), "utf8");
const regexes = [];
for (const line of lpx.split("\n")) {
  const m = line.match(/~=\s*\/(.+)\/i\s+then script\("([^"]+)"\)/);
  if (m) regexes.push({ re: new RegExp(m[1], "i"), script: path.basename(m[2]) });
}
check("lpx 解析出 9 条脚本正则", regexes.length === 9);
const byScript = {};
for (const { re, script } of regexes) (byScript[script] = byScript[script] || []).push(re);
const hits = (script, url) => (byScript[script] || []).some((re) => re.test(url));

// 目标 URL 命中（含 query / 子路径分隔变体）
const hitCases = [
  ["lofter_startup_conf.js", "https://ad.lofter.com/v1.1/yitou/madr_conf"],
  ["lofter_startup_conf.js", "https://ad.lofter.com/v1.1/yitou/madr_conf?x=1"],
  ["lofter_ad_block.js", "https://ad.lofter.com/v1.1/yitou/madrs"],
  ["lofter_ad_block.js", "https://ad.lofter.com/v1.1/yitou/madrs_sdk?a=b"],
  ["lofter_ad_block.js", "https://ad.lofter.com/v1.1/yitou/madrs_api"],
  ["lofter_ad_block.js", "https://ad.lofter.com/v1.1/yitou/madr_pre?category=STARTUP"],
  ["lofter_mine_slim.js", "https://api.lofter.com/v1.1/meInfo.api"],
  ["lofter_mine_slim.js", "https://api.lofter.com/v1.1/meInfo.api?t=1"],
  ["lofter_pve_splash.js", "https://api.lofter.com/tango/config/list/pub"],
  ["lofter_pve_splash.js", "https://api.lofter.com/tango/config/list/pub?x=1"],
  ["lofter_tab_config.js", "https://api.lofter.com/v1.1/tabConfig.api"],
  ["lofter_pve_entry.js", "https://api.lofter.com/v1.1/usercounts.api"],
  ["lofter_pve_entry.js", "https://api.lofter.com/v1.1/configs.api?x=1"],
  ["lofter_store_vip_clean.js", "https://www.lofter.com/front/membership/store-vip"],
  ["lofter_store_vip_clean.js", "https://www.lofter.com/front/membership/store-vip?from=app"],
  ["lofter_store_vip_clean.js", "https://www.lofter.com/front/membership/store-vip#top"],
  ["lofter_store_rank_fix.js", "https://api.lofter.com/recommend/bookStoreRank.json"],
  ["lofter_store_rank_fix.js", "https://api.lofter.com/recommend/bookStoreRank.json?page=1"],
];
for (const [script, url] of hitCases) check("命中 " + script + " <- " + url, hits(script, url));

// 子路径 / 前缀变体不命中
const missCases = [
  ["lofter_store_vip_clean.js", "https://www.lofter.com/front/membership/store-vip/purchase"],
  ["lofter_store_vip_clean.js", "https://www.lofter.com/front/membership/store-vip2"],
  ["lofter_startup_conf.js", "https://ad.lofter.com/v1.1/yitou/madr_conf_v2"],
  ["lofter_ad_block.js", "https://ad.lofter.com/v1.1/yitou/madrs_v2"],
  ["lofter_ad_block.js", "https://ad.lofter.com/v1.1/yitou/madrs_sdks"],
  ["lofter_ad_block.js", "https://ad.lofter.com/v1.1/yitou/madr_preview"],
  ["lofter_mine_slim.js", "https://api.lofter.com/v1.1/meInfo.apix"],
  ["lofter_pve_splash.js", "https://api.lofter.com/tango/config/list/public"],
  ["lofter_pve_splash.js", "https://api.lofter.com/tango/config/list/pub2"],
  ["lofter_tab_config.js", "https://api.lofter.com/v1.1/tabConfig.apix"],
  ["lofter_pve_entry.js", "https://api.lofter.com/v1.1/usercounts.apix"],
  ["lofter_pve_entry.js", "https://api.lofter.com/v1.1/configs.apix"],
  ["lofter_store_rank_fix.js", "https://api.lofter.com/recommend/bookStoreRank.jsonx"],
];
for (const [script, url] of missCases) check("不命中 " + script + " <- " + url, !hits(script, url));

console.log("\n合计: 通过 " + pass + "，失败 " + fail);
process.exit(fail ? 1 : 0);
