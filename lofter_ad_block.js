/**
 * LOFTER 去广告 · 广告请求空响应
 *
 * 作用：拦截 LOFTER 客户端向广告服务端「拉取填充」的接口，一律返回
 *       「无填充（ads 为空）」结构，客户端据此不渲染任何广告位。
 *
 * 匹配（Loon http-response）：
 *   https://ad.lofter.com/v1.1/yitou/madrs      常规填充（含 GLOBAL 吸边）
 *   https://ad.lofter.com/v1.1/yitou/madrs_sdk  多 SDK 竞价位（含 STARTUP 开屏）
 *   https://ad.lofter.com/v1.1/yitou/madrs_api  直客/自有填充（含 STARTUP 开屏）
 *   https://ad.lofter.com/v1.1/yitou/madr_pre   开屏预加载（STARTUP/1）
 *
 * 依据（2026-12-12 两次抓包，LOFTER iOS 8.3.78，设备 CC0E36DA…）：
 *   服务端在无广告可填充时原样返回
 *   [{"ads":[],"result":0,"err":"","next_req":5,"traceId":"","_trace":null,
 *     "config":{"positions":[{"category":"EXPLOREFEEDNATIVE","location":"10017",
 *     "canUseCache":1}],"layerConfig":{"detectCount":1,"timeout":1500}}}]
 *   第一次抓包 10 次拉取：3 次有填充（EXPLOREBANNER/10006、EXPLOREFEEDNATIVE/
 *   10001,10010,10011），7 次本就是空填充。
 *   第二次抓包补充：category=STARTUP&location=1 的开屏广告出现在 madrs_sdk
 *   （32 条竞价位）、madrs_api（1 条直客）、madr_pre（1 条预加载）三处，
 *   确认「空数组」即客户端的正常无填充分支。
 *
 * 实现要点：
 *   1. 回显请求里的 category / location，保证客户端拿到的广告位坐标与请求一致；
 *   2. canUseCache 与服务端保持一致：GLOBAL（吸边，空填充时为 0）取 0，其余取 1
 *      （STARTUP 填充态实测为 1）；
 *   3. 任一环节异常一律放行原响应（fail-open），绝不让 App 因脚本报错卡住。
 *
 * @author SlackOff[https://github.com/GameSlave]
 * @date 2026-12-12 15:40
 */

function parseForm(str) {
  var out = {};
  if (typeof str !== 'string' || str.length === 0) return out;
  str.split('&').forEach(function (pair) {
    var i = pair.indexOf('=');
    if (i < 0) return;
    var k = pair.slice(0, i);
    var v = pair.slice(i + 1);
    try {
      out[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, ' '));
    } catch (e) {
      out[k] = v;
    }
  });
  return out;
}

function queryOf(url) {
  var q = String(url || '').split('?')[1];
  if (!q) return {};
  return parseForm(q.split('#')[0]);
}

function positionsOf(form) {
  var category = form.category || 'GLOBAL';
  var locs = String(form.location || '').split(',').filter(function (x) {
    return x.length > 0;
  });
  var canUseCache = category === 'GLOBAL' ? 0 : 1;
  return locs.map(function (location) {
    return { category: category, location: location, canUseCache: canUseCache };
  });
}

function emptyPayload(form) {
  return [
    {
      ads: [],
      result: 0,
      err: '',
      next_req: 5,
      traceId: '',
      _trace: null,
      config: {
        positions: positionsOf(form),
        layerConfig: { detectCount: 1, timeout: 1500 }
      }
    }
  ];
}

try {
  var reqBody = typeof $request !== 'undefined' && $request ? $request.body : '';
  var form = parseForm(reqBody);
  if (!form.category && !form.location) {
    var q = queryOf($request && $request.url);
    if (q.category || q.location) form = q;
  }
  $done({ body: JSON.stringify(emptyPayload(form)) });
} catch (e) {
  console.log('lofter_ad_block 异常，放行原响应：' + e);
  var original = typeof $response !== 'undefined' && $response && $response.body
    ? $response.body
    : '[]';
  $done({ body: original });
}
