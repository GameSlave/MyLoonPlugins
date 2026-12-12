/**
 * LOFTER 去开屏 · 从广告配置里摘掉 STARTUP 广告位
 *
 * 为什么必须改配置，而不是只让拉取接口返回空：
 *   LOFTER 的开屏由多个广告 SDK 并行竞价，配置接口会把每个 SDK 的 STARTUP 广告位
 *   （slotId）下发给客户端，创意由各 SDK 自己向自家服务器拉取，不经过 ad.lofter.com。
 *   只把拉取接口置空，只能挡住「直客/自有」那一路，穿山甲等 SDK 的开屏仍会出现。
 *   把配置里的 STARTUP 广告位摘掉后，客户端根本不会注册开屏位，SDK 也就不去拉了。
 *
 * 匹配（Loon http-response）：
 *   POST/GET https://ad.lofter.com/v1.1/yitou/madr_conf
 *
 * 依据（2026-12-12 16:02 抓包，LOFTER iOS 8.3.78）：
 *   response.locations 共 73 个广告位，STARTUP/1 一条，descr="开机"，
 *     ext 含 timeoutMsOfBoot / spreadContinueSecond / showCountdown 等开屏参数；
 *   各 SDK 配置里的 STARTUP 广告位数量：csjSdk(穿山甲) 65 个、zySdk 3 个、
 *     csjBidding 2 个、beiziSdk 2 个、msSdk 1 个、ylhSdk 1 个。
 *   也就是说开屏位共 75 个竞价入口，全部按 category=STARTUP 统一摘除。
 *
 * 处理范围：
 *   1. 删除所有 SDK 配置里的 categories[].category == "STARTUP"；
 *   2. 删除 locations[] 里 category == "STARTUP" 的广告位定义；
 *   3. 其余（奖励视频、信息流、搜索原生等）原样保留，不动业务。
 *
 * @author SlackOff[https://github.com/GameSlave]
 * @date 2026-12-12 16:02
 */

// 需要摘除的广告位类型。若哪天想把「我的」页广告位也一并关掉，把 'MYENTRANCE' 加进来即可。
var DROP_CATEGORIES = ['STARTUP'];

function shouldDrop(node, parentKey) {
  if (!node || typeof node !== 'object') return false;
  if (parentKey !== 'categories' && parentKey !== 'locations') return false;
  return DROP_CATEGORIES.indexOf(node.category) >= 0;
}

function clean(node, parentKey) {
  var i;
  if (Object.prototype.toString.call(node) === '[object Array]') {
    var out = [];
    for (i = 0; i < node.length; i++) {
      if (!shouldDrop(node[i], parentKey)) out.push(clean(node[i], null));
    }
    return out;
  }
  if (node && typeof node === 'object') {
    var obj = {};
    for (var k in node) {
      if (Object.prototype.hasOwnProperty.call(node, k)) obj[k] = clean(node[k], k);
    }
    return obj;
  }
  return node;
}

try {
  var conf = JSON.parse($response.body);
  if (!conf || typeof conf !== 'object' || !conf.response || typeof conf.response !== 'object') {
    $done({});
  } else {
    var before = JSON.stringify(conf.response);
    var cleaned = clean(conf.response, null);
    var after = JSON.stringify(cleaned);
    conf.response = cleaned;
    console.log('LOFTER 开屏位已摘除，配置体积 ' + before.length + ' -> ' + after.length + ' 字节');
    $done({ body: JSON.stringify(conf) });
  }
} catch (e) {
  console.log('lofter_startup_conf 异常，放行原响应：' + e);
  $done({});
}
