/**
 * LOFTER 去「挑战」入口（话题/发现页头部）
 *
 * 作用：把接口下发的 challengeTagVO（「挑战」入口卡，含模板图与跳转话题）
 *       置为 null，页面不再渲染这个入口。字段保留为 null，客户端按「无挑战」处理。
 *
 * 匹配（Loon http-response）：
 *   POST https://api.lofter.com/v1.1/newTag.api
 *
 * 依据（2026-12-12 19:21 抓包，LOFTER iOS 8.3.78，161 条请求）：
 *   newTag.api（method=newTagConfig）的 response 顶层字段：
 *     challengeTagVO = {type:2, tag:"你可能不认识我推", status:1,
 *                       templateImage:"https://imglf5.lf127.net/bkimg/…/…jpg"}
 *   两次调用（tag=你可能不认识我推 / 我推的两种风味）各带 1 条，status 均为 1。
 *   全份抓包中「挑战」只出现在这里（其余命中都是发布模板名、广告位描述、
 *   小说话术，不是入口），所以这是该入口唯一的数据来源。
 *
 * 处理范围：
 *   1. response.challengeTagVO 置 null；
 *   2. 兜底：递归清掉任意层级的 challengeTagVO / challengeInfo / challengeList
 *      （官方若把该字段塞进 items 里，仍然命中）；
 *   3. 其余字段（tag、tagConfig、filterCategoryList、extFunctions 里的
 *      「企划广场」等）逐字节不动。
 *
 * @author SlackOff[https://github.com/GameSlave]
 * @date 2026-12-12 19:35
 */

var DROP_KEYS = ['challengeTagVO', 'challengeInfo', 'challengeList'];

function scrub(node) {
  var hit = 0;
  if (Object.prototype.toString.call(node) === '[object Array]') {
    for (var i = 0; i < node.length; i++) hit += scrub(node[i]);
    return hit;
  }
  if (node && typeof node === 'object') {
    for (var k in node) {
      if (!Object.prototype.hasOwnProperty.call(node, k)) continue;
      if (DROP_KEYS.indexOf(k) >= 0) {
        if (node[k] !== null && node[k] !== undefined) hit++;
        node[k] = null;
      } else {
        hit += scrub(node[k]);
      }
    }
  }
  return hit;
}

try {
  var data = JSON.parse($response.body);
  var r = data && data.response;
  if (!r || typeof r !== 'object') {
    $done({});
  } else {
    var n = scrub(r);
    if (n > 0) {
      console.log('LOFTER 挑战入口已移除：' + n + ' 处');
      $done({ body: JSON.stringify(data) });
    } else {
      $done({});
    }
  }
} catch (e) {
  console.log('lofter_tag_challenge 异常，放行原响应：' + e);
  $done({});
}
