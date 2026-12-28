/**
 * 丰巢小程序 · 去底栏「会员直降」中间按钮与营销 tab
 *
 * 依据（2026-12-28 抓包）：
 *   GET webchatapp.fcbox.com/fcboxactivityweb/api/v2/clientPage/getUserClientPageInfo
 *   返回 data.homePageConfig 为 JSON 字符串，其中
 *   bottomNavigation.showMiddleTab=true 控制底栏中间凸起的「会员直降」按钮，
 *   置 false 即不显示。
 *   homeTabList 接口结构未抓到 body，疑似底栏 tab 配置，故防御式处理：
 *   递归移除数组中 tabText/text/name/title 为「洗衣洗鞋」或「会员直降」的项；
 *   若洗衣洗鞋 tab 写死在小程序包里（不走接口下发），则本脚本去不掉。
 *
 * 安全：仅处理上述两个接口的响应；任何异常一律 $done({}) 原样放行，
 *       绝不报错卡页面。首页金刚区（jinGangFirst goldList）不在处理范围内。
 */

(function () {
  var DROP_TABS = ["洗衣洗鞋", "会员直降"];
  var LABEL_KEYS = ["tabText", "text", "name", "title"];
  var changed = false;

  function isPlainObject(v) {
    return v !== null && typeof v === "object" && !Array.isArray(v);
  }

  function isDropTab(item) {
    if (!isPlainObject(item)) return false;
    for (var i = 0; i < LABEL_KEYS.length; i++) {
      var v = item[LABEL_KEYS[i]];
      if (typeof v === "string" && DROP_TABS.indexOf(v.trim()) !== -1) return true;
    }
    return false;
  }

  // 递归处理：bottomNavigation.showMiddleTab 置 false；移除营销 tab 项。
  function walk(node, depth) {
    if (depth > 12 || node === null || typeof node !== "object") return node;
    if (Array.isArray(node)) {
      var kept = [];
      var dropped = 0;
      for (var i = 0; i < node.length; i++) {
        if (isDropTab(node[i])) {
          dropped++;
        } else {
          kept.push(walk(node[i], depth + 1));
        }
      }
      // 防御：过滤后为空则保留原数组，避免把底栏清空导致页面异常。
      if (dropped > 0 && kept.length > 0) changed = true;
      return kept.length > 0 ? kept : node;
    }
    var keys = Object.keys(node);
    for (var j = 0; j < keys.length; j++) {
      var k = keys[j];
      var v = node[k];
      if (k === "bottomNavigation" && isPlainObject(v) && "showMiddleTab" in v) {
        if (v.showMiddleTab !== false) {
          v.showMiddleTab = false;
          changed = true;
        }
        node[k] = walk(v, depth + 1);
      } else if (k === "homePageConfig" && typeof v === "string") {
        try {
          var cfg = JSON.parse(v);
          var before = changed;
          cfg = walk(cfg, depth + 1);
          if (changed !== before) node[k] = JSON.stringify(cfg);
        } catch (e) {
          // homePageConfig 不是合法 JSON 字符串则原样保留
        }
      } else {
        node[k] = walk(v, depth + 1);
      }
    }
    return node;
  }

  try {
    var url = ($request && $request.url) || "";
    if (!/clientPage\/(?:getUserClientPageInfo|homeTabList)(?:[/?#]|$)/.test(url)) {
      $done({});
      return;
    }
    var body = $response && $response.body;
    if (!body || typeof body !== "string") {
      $done({});
      return;
    }
    var obj = JSON.parse(body);
    obj = walk(obj, 0);
    if (!changed) {
      $done({});
      return;
    }
    $done({ body: JSON.stringify(obj) });
  } catch (e) {
    $done({});
  }
})();
