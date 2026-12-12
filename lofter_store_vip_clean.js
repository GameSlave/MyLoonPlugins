/**
 * LOFTER 去「精选专区」会员入口（H5 页面）
 *
 * 背景：底栏「书城」打开的是 H5 页面 https://www.lofter.com/front/membership/store-vip ，
 *       该页面标题就是「精选专区」，内容是会员商城（推荐流 + 榜单）。页面内的
 *       「精选专区会员」卡片（副标题「10万+精选文章会员畅读」，右侧按钮跳
 *       /front/membership/store-vip/purchase）就是会员入口。
 *
 * 为什么必须用注入而不是改接口：这张卡片由前端 bundle 直接渲染
 *   （store-vip/home.<hash>.js 里的 div.Ak > [div.Mk > span "精选专区会员", …] > 购买按钮），
 *   api.lofter.com 的推荐流 / 榜单词条里没有任何会员字段，改接口改不掉它。
 *   页面 HTML 里也没有 CSP，所以可以安全地在 </head> 前插入一段脚本，
 *   按文案定位卡片并隐藏（display:none，不删节点，不破坏 React 的 diff）。
 *
 * 匹配（Loon http-response）：
 *   https://www.lofter.com/front/membership/store-vip
 *   需要 MITM 覆盖 www.lofter.com。
 *
 * 实现要点：
 *   1. 只隐藏文案恰好是「精选专区会员」的那张卡片，向上最多找 3 层，祖先文本超过
 *      120 字或子元素多于 4 个就停手，避免误伤整块内容区；
 *   2. MutationObserver + 20 次 500ms 轮询双保险，React 重新挂载后会再隐藏一次；
 *   3. 注入前检查标记，重复注入不会叠加；非目标页面（不含精选专区/application）直接放行；
 *   4. 任一环节异常一律放行原响应（fail-open）。
 *
 * @author SlackOff[https://github.com/GameSlave]
 * @date 2026-12-12 16:35
 */

var MARK = 'id="lf-store-vip-clean"';

var SNIPPET = '<script id="lf-store-vip-clean">' +
  '(function(){' +
  'var T="\\u7cbe\\u9009\\u4e13\\u533a\\u4f1a\\u5458";' +
  'function norm(s){return (s||"").replace(/\\s+/g,"");}' +
  'function hide(){' +
  'var all=document.querySelectorAll("span,div,p,section");' +
  'for(var i=0;i<all.length;i++){' +
  'var el=all[i];' +
  'if(el.childElementCount!==0)continue;' +
  'if(norm(el.textContent)!==T)continue;' +
  'var card=el;' +
  'for(var k=0;k<3;k++){' +
  'var p=card.parentElement;' +
  'if(!p||p===document.body||p.id==="application")break;' +
  'if(norm(p.textContent).length>120||p.childElementCount>4)break;' +
  'card=p;' +
  '}' +
  'if(card&&card.style)card.style.setProperty("display","none","important");' +
  '}' +
  '}' +
  'function boot(){' +
  'hide();' +
  'try{new MutationObserver(hide).observe(document.documentElement,{childList:true,subtree:true});}catch(e){}' +
  'var n=0;var t=setInterval(function(){hide();if(++n>20)clearInterval(t);},500);' +
  '}' +
  'if(document.readyState==="loading"){document.addEventListener("DOMContentLoaded",boot);}else{boot();}' +
  '})();' +
  '</script>';

try {
  var body = $response && typeof $response.body === 'string' ? $response.body : '';
  if (body.length === 0 || body.indexOf(MARK) >= 0) {
    $done({});
  } else if (body.indexOf('精选专区') < 0 && body.indexOf('id="application"') < 0) {
    // 不是精选专区页面（例如被重定向到登录页），不动
    $done({});
  } else {
    var out = body.indexOf('</head>') >= 0
      ? body.replace('</head>', SNIPPET + '</head>')
      : SNIPPET + body;
    console.log('LOFTER 精选专区：已注入会员卡片隐藏脚本');
    $done({ body: out });
  }
} catch (e) {
  console.log('lofter_store_vip_clean 异常，放行原响应：' + e);
  $done({});
}
