/**
 * LOFTER 去广告 · 纸片人（PVE）开屏视频
 *
 * 作用：把 tango 配置接口下发的 pve.splash（开屏视频促销位）置为「已过期且无素材」，
 *       保留字段结构，客户端只做时间判断，因此不会报错。
 *
 * 匹配（Loon http-response）：
 *   https://api.lofter.com/tango/config/list/pub
 *
 * 依据（2026-12-12 抓包）：该接口返回一组「键 -> JSON 字符串」的配置，其中
 *   "pve.splash":"{\"startTime\":1773417600000,\"endTime\":1773849599000,
 *                 \"videoUrl\":\"https:\/\/lofter.lf127.net\/…\/liyan_faststart.mp4\",
 *                 \"videoBgmUrl\":\"\",\"videoType\":\"normal\"}"
 *   同批配置里的 aggregation.entry 是纸片人首页三张运营图，不是广告位，脚本不动它。
 *
 * @author SlackOff[https://github.com/GameSlave]
 * @date 2026-12-12 15:40
 */

var EXPIRED_SPLASH = JSON.stringify({
  startTime: 0,
  endTime: 0,
  videoUrl: '',
  videoBgmUrl: '',
  videoType: 'normal'
});

try {
  var obj = JSON.parse($response.body);
  if (obj && typeof obj === 'object' && typeof obj['pve.splash'] === 'string') {
    obj['pve.splash'] = EXPIRED_SPLASH;
    $done({ body: JSON.stringify(obj) });
  } else {
    $done({});
  }
} catch (e) {
  console.log('lofter_pve_splash 异常，放行原响应：' + e);
  $done({});
}
