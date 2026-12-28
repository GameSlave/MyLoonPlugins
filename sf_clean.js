// 顺丰速运+ 首页/我的页面模块净化：防御式移除 module-config 与 userCentre 中的营销模块/入口
// 抓包确认 userCentre 结构：{success,obj:[{functionId,functionName,functionEntrance,...}]}
// 区块标题（积分商城/优惠福利等）不在数据里，是小程序静态分组，故按入口名 functionName 精确删除：
//   首页标题词：超值券包 / 超值福利 / 生活服务
//   我的标题词：积分商城 / 会员活动 / 省钱福利 / 优惠福利 / 其他服务 / 兑换专区
// 抓包确认 module-config 结构：{obj:[{positionChannel,positionName,sceneList:[
//   {sceneName,subjectContent,typeId,typeLabel,...}]}]}，首页 positionId=wxapp-index-2025-new，
//   AI 入口 sceneName='AI智能体'、subjectContent='AI小丰'，按 sceneName 精确删除。
//   我的入口名（精确匹配，防「设置」误伤「防诈设置」）：
//     优惠福利：校园福利/顺丰礼品卡/企业合作/企业福利/家庭账户
//     其他服务：签署记录/理赔中心/体验社区/丰小码/会话消息/反馈建议/错送件反馈/设置
//     省钱福利：顺运年卡
// 删完区块变空壳，静态标题可能还在。
// 核心模块（寄快递/查快递/我的/安全认证/实名认证等）绝不整表清空；过滤后为空保留原数组；
// 任何异常原样放行，绝不卡页面。底栏 tab 若写死在小程序包里则去不掉。
(function () {
  try {
    var url = ($request && $request.url) || "";
    if (!/(?:module-config|userCentre)\/query(?:[/?#]|$)/.test(url)) return $done({});
    var body = $response && $response.body;
    if (!body) return $done({});
    var obj = JSON.parse(body);
    var targets = ["超值券包", "超值福利", "生活服务",
      "积分商城", "会员活动", "省钱福利", "优惠福利", "其他服务", "兑换专区",
      "AI小丰"];
    var exactTargets = ["校园福利", "顺丰礼品卡", "企业合作", "企业福利", "家庭账户",
      "签署记录", "理赔中心", "体验社区", "丰小码", "会话消息", "反馈建议",
      "错送件反馈", "设置", "顺运年卡", "AI智能体"];
    var nameKeys = ["name", "title", "text", "moduleName", "tabText", "label",
      "functionName", "sceneName", "subjectContent"];
    var changed = false;

    function isTarget(item) {
      if (!item || typeof item !== "object" || Array.isArray(item)) return false;
      for (var i = 0; i < nameKeys.length; i++) {
        var v = item[nameKeys[i]];
        if (typeof v === "string") {
          for (var j = 0; j < exactTargets.length; j++) {
            if (v === exactTargets[j]) return true;
          }
          for (var j2 = 0; j2 < targets.length; j2++) {
            if (v.indexOf(targets[j2]) !== -1) return true;
          }
        }
      }
      return false;
    }

    function walk(node, depth) {
      if (!node || typeof node !== "object" || depth > 12) return node;
      if (Array.isArray(node)) {
        var kept = [];
        for (var i = 0; i < node.length; i++) {
          if (isTarget(node[i])) { changed = true; continue; }
          kept.push(walk(node[i], depth + 1));
        }
        // 过滤后为空保留原数组，防清空底栏/模块表
        return kept.length === 0 && node.length > 0 ? node : kept;
      }
      for (var k in node) {
        if (Object.prototype.hasOwnProperty.call(node, k)) {
          node[k] = walk(node[k], depth + 1);
        }
      }
      return node;
    }

    var out = walk(obj, 0);
    if (!changed) return $done({});
    return $done({ body: JSON.stringify(out) });
  } catch (e) {
    return $done({});
  }
})();
