/**
 * LOFTER 书城 · 修复「网络错误」提示
 *
 * 背景：书城（H5 https://www.lofter.com/front/membership/store-vip）刷新时，前端仍会调
 *   GET https://api.lofter.com/recommend/bookStoreRank.json
 *   但该接口已被服务端下线，2026-12-12 抓包实测返回 404（nginx 的「您访问的地址不存在」HTML，
 *   last-modified 2026-11-27）。前端 bundle（store-vip/home.*.js）的请求封装里，
 *   任何 reject 都会弹 toast：
 *     error: function(e,t){ … case 1: yi("网络错误"); … }
 *   于是书城每次刷新都提示「网络错误」。
 *
 * 该接口的消费方（同一 bundle）：
 *     ua("//api.lofter.com/recommend/bookStoreRank.json", {method:"GET", successCode:[0,200], …})
 *     → 读 r.data.list，按 itemType===1 取 postData.postView 拼成 {items, times}
 *   因此只要返回 code=0 且 data.list 存在的 JSON，调用方就会正常 resolve，toast 不再出现。
 *   榜单实际内容已由新接口 /newapi/bookstore/rank/home 提供（该接口 200，不受影响）。
 *
 * 实现方式：请求侧直接合成响应（不发出请求）。
 *   1. 不走「等 404 再改响应」，避免原响应 content-encoding: br / content-type: text/html
 *      残留导致解码失败；
 *   2. 显式补齐 CORS 头：页面在 www.lofter.com，接口在 api.lofter.com，跨域且 withCredentials=true，
 *      必须回 Access-Control-Allow-Origin 具体来源 + Allow-Credentials，不能用 *；
 *   3. 返回空 list（不伪造内容），页面该模块自然为空；
 *   4. 任一环节异常一律放行原始请求（fail-open），不影响正常访问。
 *
 * 匹配（Loon http-request）：
 *   GET https://api.lofter.com/recommend/bookStoreRank.json
 *
 * @author SlackOff[https://github.com/GameSlave]
 * @date 2026-12-12 19:35
 */

var OK_BODY = '{"code":0,"msg":"成功","data":{"list":[]}}';

try {
  $done({
    response: {
      status: 200,
      headers: {
        'Content-Type': 'application/json;charset=UTF-8',
        'Access-Control-Allow-Origin': 'https://www.lofter.com',
        'Access-Control-Allow-Credentials': 'true',
        'Cache-Control': 'no-store'
      },
      body: OK_BODY
    }
  });
} catch (e) {
  console.log('lofter_store_rank_fix 异常，放行原请求：' + e);
  $done({});
}
