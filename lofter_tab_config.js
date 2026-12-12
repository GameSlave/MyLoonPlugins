/**
 * LOFTER 精简首页 · 摘掉「破次元」频道入口
 *
 * 作用：首页顶部的横向频道栅由 tabConfig.api 一次性下发，其中「破次元」
 *       是一个外链频道（pve-boyfriends，即破次元恋人 H5）。把它从名单里删掉，
 *       首页频道栅就不再出现该入口，其余频道（广场/视频/听书/漫画/连载/模拟器/剧场）原样保留。
 *
 * 匹配（Loon http-response）：
 *   GET https://api.lofter.com/v1.1/tabConfig.api
 *
 * 依据（2026-12-12 16:10 抓包，LOFTER iOS 8.3.78）：
 *   response.squareTabList 共 8 个频道：
 *     广场(id 1) / 视频(2) / 听书(3) / 漫画(7) / 连载(4) /
 *     破次元(8, type 1, url …/pve-boyfriends/home-tab) / 模拟器(5) / 剧场(6)
 *   埋点 da_screen 的 pageTitle 确认该 H5 页面名称为「破次元恋人」。
 *
 * 处理规则：
 *   1. tab == '破次元' 的条目删除；
 *   2. 兜底：url 里含 pve-boyfriends 的条目一并删除（改名后仍能命中）。
 *   想连带去掉「模拟器」「剧场」，把下面的 DROP_TABS 补上即可。
 *
 * @author SlackOff[https://github.com/GameSlave]
 * @date 2026-12-12 16:25
 */

var DROP_TABS = ['破次元'];
var DROP_URL_KEYWORDS = ['pve-boyfriends'];

function shouldDrop(item) {
  if (!item || typeof item !== 'object') return false;
  if (DROP_TABS.indexOf(item.tab) >= 0) return true;
  var url = String(item.url || '');
  for (var i = 0; i < DROP_URL_KEYWORDS.length; i++) {
    if (url.indexOf(DROP_URL_KEYWORDS[i]) >= 0) return true;
  }
  return false;
}

try {
  var data = JSON.parse($response.body);
  var r = data && data.response;
  if (!r || Object.prototype.toString.call(r.squareTabList) !== '[object Array]') {
    $done({});
  } else {
    var kept = [];
    for (var i = 0; i < r.squareTabList.length; i++) {
      if (!shouldDrop(r.squareTabList[i])) kept.push(r.squareTabList[i]);
    }
    console.log('LOFTER 首页频道：' + r.squareTabList.length + ' -> ' + kept.length);
    r.squareTabList = kept;
    $done({ body: JSON.stringify(data) });
  }
} catch (e) {
  console.log('lofter_tab_config 异常，放行原响应：' + e);
  $done({});
}
