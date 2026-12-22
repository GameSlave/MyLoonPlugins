/**
 * LOFTER 精简「我的」页面
 *
 * 作用：只保留实用入口，去掉「我的」页上的推广、游戏、电商、增值消费类入口与运营卡片。
 *
 * 匹配（Loon http-response）：
 *   POST https://api.lofter.com/v1.1/meInfo.api
 *
 * 依据（2026-12-12 16:02 抓包，LOFTER iOS 8.3.78）：
 *   「我的」页由 meInfo.api 的 response 一次性下发，其中
 *   myApps 19 个入口：
 *     每日福利 / 虚拟恋人 / 约稿吃谷 / 装扮中心 / 模拟器 / 创作者中心 / 提问箱 /
 *     草稿箱 / 礼物背包 / 我的钱包 / 活动中心 / 合伙人 / 游戏中心 / 神游 /
 *     互动剧场 / 绘旅人 / 网易乐谷 / 帮助与投诉 / 好礼兑换
 *   另有 gameOpen=1 + gameImage + gameTxt="活动中心"（页内游戏横幅）、
 *   pveEntry（虚拟恋人消息卡片，cardType=3）、
 *   myWallet.notices[0]={"content":"糖果券限时免费领"}（钱包促销条）。
 *
 * 保留（KEEP_TITLES，按 title 精确匹配，改动这里即可增删）：
 *   创作者中心、提问箱、草稿箱、我的钱包、帮助与投诉
 *
 * 去掉：其余 14 个入口 + 游戏横幅 + 虚拟恋人卡片 + 钱包促销条。
 *
 * @author SlackOff[https://github.com/GameSlave]
 * @date 2026-12-22 08:55
 */

var KEEP_TITLES = ['创作者中心', '提问箱', '草稿箱', '我的钱包', '帮助与投诉'];

try {
  var data = JSON.parse($response.body);
  var r = data && data.response;
  if (!r || typeof r !== 'object') {
    $done({});
  } else {
    var bail = false;
    if (Object.prototype.toString.call(r.myApps) === '[object Array]') {
      var kept = [];
      for (var i = 0; i < r.myApps.length; i++) {
        var app = r.myApps[i];
        if (app && KEEP_TITLES.indexOf(app.title) >= 0) kept.push(app);
      }
      console.log('LOFTER 我的页入口：' + r.myApps.length + ' -> ' + kept.length);
      if (kept.length === 0 && r.myApps.length > 0) {
        // 白名单零命中：多半是官方改名，放行原响应，避免入口被删光
        console.log('lofter_mine_slim 白名单零命中，熔断放行原响应');
        bail = true;
      } else {
        r.myApps = kept;
      }
    }
    if (bail) {
      $done({});
    } else {

    // 页内游戏/活动横幅
    r.gameOpen = 0;
    r.iosGameOpen = 0;

    // 虚拟恋人（PVE）消息卡片、福利卡片
    r.pveEntry = null;
    r.fuliInfo = null;
    r.yinInfo = null;

    // 钱包里的促销条（糖果券限时免费领等），余额信息保留
    if (r.myWallet && typeof r.myWallet === 'object'
      && Object.prototype.toString.call(r.myWallet.notices) === '[object Array]') {
      r.myWallet.notices = [];
    }

    $done({ body: JSON.stringify(data) });
    }
  }
} catch (e) {
  console.log('lofter_mine_slim 异常，放行原响应：' + e);
  $done({});
}
