/**
 * LOFTER 去「破次元恋人」入口 · 首页悬浮入口
 *
 * 作用：把接口下发的 pveEntry（破次元恋人悬浮入口，带「虚拟恋人」标题图和气泡动效）
 *       置空，首页不再出现该悬浮入口。字段保留为 null，客户端按「无入口」处理。
 *
 * 匹配（Loon http-response，同一脚本挂两条规则）：
 *   POST https://api.lofter.com/v1.1/usercounts.api   首页冷启动配置，pveEntry.type=3
 *   POST https://api.lofter.com/v1.1/configs.api      全局配置，pveEntry.type=0
 *
 * 依据（2026-12-12 16:10 抓包，LOFTER iOS 8.3.78）：
 *   usercounts.response.pveEntry = {type:3, clickUrl:…/pve-boyfriends/home,
 *     textIcon:…/virtual_lover_title_home_page.png, lottieUrl:…/bubble.json}
 *   configs.response.pveEntry   = {type:0, clickUrl:…/pve-boyfriends/home/?…&source=main}
 *   两者 clickUrl 都指向破次元恋人 H5，故按 clickUrl 是否含 pve-boyfriends 判断，
 *   不做无条件删除——若哪天官方把这个字段复用作别的入口，脚本不会误伤。
 *
 * 「我的」页里的 pveEntry 已由 lofter_mine_slim.js 处理，本脚本不重复。
 *
 * @author SlackOff[https://github.com/GameSlave]
 * @date 2026-12-12 16:25
 */

var URL_KEYWORDS = ['pve-boyfriends'];

function isPveEntry(entry) {
  if (!entry || typeof entry !== 'object') return false;
  var url = String(entry.clickUrl || entry.defaultClickUrl || '');
  for (var i = 0; i < URL_KEYWORDS.length; i++) {
    if (url.indexOf(URL_KEYWORDS[i]) >= 0) return true;
  }
  return false;
}

try {
  var data = JSON.parse($response.body);
  var r = data && data.response;
  if (!r || typeof r !== 'object' || !isPveEntry(r.pveEntry)) {
    $done({});
  } else {
    r.pveEntry = null;
    console.log('LOFTER 破次元恋人入口已移除：' + ($request && $request.url ? $request.url.split('?')[0] : ''));
    $done({ body: JSON.stringify(data) });
  }
} catch (e) {
  console.log('lofter_pve_entry 异常，放行原响应：' + e);
  $done({});
}
