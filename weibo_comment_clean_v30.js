// 2026-12-20  v30
//
// 职责：接管插件 [Script] 中指向本文件的 13 条规则，做去广告、清身份标识、去 AI 入口。
//   1) 身份标识：user/author/mblog_user/reply_user 只保留 ID/昵称/头像/主页，
//      另保留 verified* 与 user_credit——缺少 verified_type_ext / verified_level / user_credit
//      会把红 V 降级成黄 V，故这三项必须留在白名单内。
//   2) AI 入口：删除任意层级的 ai_search* 节点、「问智搜」菜单与卡片、底栏 AI 按钮。
//   3) 其他入口：「猜你想搜」（cardlist 17/58）、「听微博」（voice）、「解锁真爱粉徽章」（reward_*）、
//      未读数营销红点、视频页播客/短剧频道与红包、品牌话题钩子 darwin_tag_ad、推广追踪字段。
//
// v25 修复（依据 346 抓包，129 会话）：
//   A) 会员标识漏出：/2/search/finder、/2/search/container_timeline、/2/video/flow_stream、
//      /2/statuses/longtext_show_batch 等接口此前不走白名单，user.mbtype/mbrank/svip/badge/icons
//      与昵称后缀 screen_name_suffix_new 原样下发。改为全接口窄口径清理（见 stripMemberBadges）：
//      只删会员与身份装饰字段，不动 level/tag/icon 等功能字段，也不做白名单裁剪。
//   B) /2/users/show 此前未被插件接管（lpx 无对应规则），个人主页/热点卡片作者的头像旁皇冠漏出；
//      现已加规则并只删会员字段，保留简介、粉丝数、认证信息等主页必需字段。
//
// v26 修复（2026-12-12）：转发漏会员标识
//   A) 详情页转发区 /2/statuses/container_detail_forward 此前由 weibo_ads.js 接管，只按
//      type === "forward" 过滤广告，不清任何用户字段：转发者 user.mbrank 与原博
//      retweeted_status.user.svip/vvip/cardid 均原样显示（抓包 capture335/23319_31730）。
//   B) 转发列表页 /2/statuses/repost_timeline 此前由 rucu6_weibo.js 接管，只过滤 hot_reposts/
//      reposts 广告，同样不清会员字段。
//   两接口改由本脚本接管，沿用各自原有的广告过滤，再由末尾全局 stripMemberBadges 统一清理。
//
// v27 修复（2026-12-20）：评论区液态底栏被连带移除
//   stripAiSearchButton 原先删掉 ai_search 键后，若 cell_item 只剩样式容器字段
//   （type/category/itemExt），会整块 delete node.bottom_bar_dyna。但
//   type=detailBottomBarDefaultButtonStyle_floating_left_side 正是液态浮动底栏的样式标记，
//   整块删除会导致底栏退回旧样式。v27 改为保留 bottom_bar_dyna 样式外壳，只删 ai_search 按钮。
//
// v28（2026-12-20）：去掉 cell_item.type 的 _floating_left_side 后缀可去掉空白占位，但液态底栏也随之消失
//   （实测反馈），说明液态样式与带 _floating_left_side 的浮动按钮槽位绑定。
//
// v29（2026-12-20）：保留 _floating_left_side 槽位（液态底栏样式恢复），不删除 ai_search，
//   把 ai_search.icon 换成 1x1 透明图、ai_search.scheme 置空：图标不可见、点击无动作，
//   但槽位自带玻璃胶囊底框（真机截图仍有空胶囊，v30 继续处理）。
//
// v30 试验（2026-12-20）：保留 cell_item.type 的 _floating_left_side 后缀（维持液态底栏），
//   同时删掉 cell_item.category 与 cell_item.itemExt，试探客户端是否会因缺少 category 而
//   跳过绘制按钮胶囊、但样式判定仍按 type 后缀生效。依据：414 抓包中该 cell_item 仅 4 个字段
//   （type/category/itemExt/ai_search），删除 ai_search（v27）与透明图标（v29）都会留胶囊。
//
// 边界（勿再回头处理）：
//   * 已由插件内其它脚本接管的接口不在本文件处理范围内——开屏广告、签到、发布按钮、分组 tab、
//     搜索页广告、 friendships、详情页 extend/show、视频全屏流等，
//     对应分支已于 v24 删除，改回外链脚本 rucu6_weibo.js / weibo_ads.js 负责。
//   * AB 配置批量关闭 343 项不采纳：会牵连首页框架开关，风险高于收益。
//   * 分享面板裁剪（/2/client/sharetype）实测无效，已撤回，勿再加。
//   * 看图页图片下方的「微信/朋友圈/QQ/保存」图标由 App 本地渲染，改接口去不掉。
//
// 约定：AI 键名正则与常量必须在主流程之前定义，否则 const 未初始化会被 try/catch 吞掉而静默失效。

const BADGE_FIELDS = ["comment_badge", "comment_badges", "badge", "badges", "badge_info", "badge_list", "user_badge", "icon_list", "icons", "icon", "icons_material", "membership", "member", "member_rank", "vip", "vip_type", "vip_level", "user_tag", "tag", "tags", "level", "credit", "screen_name_suffix_new", "screen_name_suffix", "name_suffix", "avatar_extend_info"];
// AI 入口键名（必须定义在主流程调用之前，否则 const 未初始化会被 catch 吞掉，静默失效）
// v15：由整串精确匹配改为前缀匹配，覆盖 ai_search_bar / ai_search_btn / ai_assistant_card 等变体；
//      值不再限定为对象（布尔=开关、数字=级别、字符串=样式名，均为入口控制字段）。
// v17：跳过 oid/_id 结尾的标识字段（如 video_summary.ai_summary_oid），避免删出残缺的 AI 总结卡片。
const AI_ENTRANCE_KEY = /^(?:ai[_-]?(?:search|assistant|entrance|entry|button|comment|chat|ask|summary|find|answer)|zhisou|smart[_-]?search|intelligent[_-]?search)/i;
// 节点自身的 type/itemid 命中 AI 特征且带跳转/图标字段时，判定为 AI 入口节点整体删除（兜底键名换位的情形）
const AI_TYPE_HINT = /(?:ai[_-]?(?:search|assistant|comment|chat|ask)|zhisou|smart[_-]?search)/i;
// v29：液态底栏浮动按钮保留占位、隐藏 AI 入口用的 1x1 透明 PNG（67 字节）
const AI_BLANK_ICON = "https://cdn.jsdelivr.net/gh/mathiasbynens/small@master/png-transparent.png";
// v22：未读数接口的营销类红点键（ext 为扁平数值，ext_new 为 {count,type,text,...} 对象）
// 依据抓包 5730_8197_1796728189252：这些键被清零后，真实消息未读（attention_follower_cmt 等）保持不变。
const UNREAD_JUNK = new Set([
  "supertopic_unread", "RedPackets", "card_coupon", "card_privilegeone", "card_privilegetwo",
  "feed_remind_bubble", "jieqian", "jieqian1", "jieqian2", "jieqian3", "jifen",
  "thedot_test", "thedot_test02", "globaldot_test", "licai", "licai1", "licai2", "licai3",
  "xinyongka1", "xinyongka2", "xinyongka3", "stock", "video_events", "radar_recom",
  "radar_didi", "radar_card_coupon", "health_weight", "wccaipiao",
  "story_sticker", "productcenter_dot", "commercial_Service", "wawa", "huzhu", "fenqi",
  "fafacredit", "creator_revenue", "sign_gift"
]);
// 广告/热推标题常量：必须定义在主流程之前，isAd 在主流程中即被调用
const AD_TITLES = ["广告", "热推"];
// v25：会员/身份装饰字段（窄口径）。只在「看起来是用户对象」的节点上删除，
// 刻意不含 level / tag / icon 这类可能承载功能的字段，避免误伤清晰度等级、卡片标签等。
const MEMBER_FIELDS = ["mbtype", "mbrank", "svip", "vvip", "basic_member", "mb_expire_time", "vclub_member",
  "badge", "badge_info", "cardid", "icons", "vip", "vip_type", "vip_level", "member", "member_rank",
  "comment_badge", "comment_badges", "user_badge"];
const USER_KEYS = ["user", "author", "mblog_user", "reply_user"];
const USER_KEEP = ["id", "uid", "user_id", "screen_name", "name", "nickname", "user_name", "profile_image_url", "profile_url", "verified", "verified_type", "verified_type_ext", "verified_level", "verified_reason", "user_credit"];
function pruneUserObject(u) {
  for (let k of Object.keys(u)) {
    if (USER_KEEP.indexOf(k) === -1) delete u[k];
  }
}
function removeCommentBadges(node) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (let v of node) removeCommentBadges(v);
    return;
  }
  for (let k of Object.keys(node)) {
    if (BADGE_FIELDS.indexOf(k) !== -1) {
      delete node[k];
      continue;
    }
    if (USER_KEYS.indexOf(k) !== -1 && node[k] && typeof node[k] === "object" && !Array.isArray(node[k])) {
      pruneUserObject(node[k]);
      continue;
    }
    removeCommentBadges(node[k]);
  }
}

const url = $request.url;
if (!$response) $done({});
if (!$response.body) $done({});
let body = $response.body;

let obj = JSON.parse(body);
if (url.includes("/2/cardlist")) {
  if (obj?.top) {
    delete obj.top; // 发现页 趋势 顶部头图
  }
  if (obj?.cards?.length > 0) {
    let newCards = [];
    for (let card of obj.cards) {
      if (card?.card_group?.length > 0) {
        let newGroup = [];
        for (let group of card.card_group) {
          let cardType = group.card_type;
          // 120,145 视频版块轮播图 192横版热门视频 电影 颜值 电视剧等
          if ([120, 145, 192].includes(cardType)) {
            continue;
          }
          // 我的热搜 查看更多热搜
          if (cardType === 6) {
            continue;
          }
          // 猜你想搜 / 搜索偏好设置（原作仅过滤卡片顶层，card_group 内层会漏网）
          if ([17, 58].includes(cardType)) {
            continue;
          }
          if (group?.mblog) {
            removeAvatar(group?.mblog); // 卡片挂件,关注按钮
          }
          newGroup.push(group);
        }
        card.card_group = newGroup;
        newCards.push(card);
      } else {
        let cardType = card.card_type;
        // 17猜你想搜 58搜索偏好设置
        if ([17, 58].includes(cardType)) {
          continue;
        }
        if (card?.mblog) {
          removeAvatar(card?.mblog); // 卡片挂件,关注按钮
        }
        newCards.push(card);
      }
    }
    obj.cards = newCards;
  }
  // 兜底：任意深度的「猜你想搜」节点（card_type 17 / 58 或标题含关键词）
  try { stripGuessSearch(obj, 0); } catch (e) {}
} else if (url.includes("/2/comments/")) {
  // 评论区（v15：由 build_comments 放宽到 /2/comments/ 全部接口，
  // 不同入口（首页/关注/超话/发现）进入同一评论区时接口路径可能不同）
  if (obj?.datas?.length > 0) {
    let newItems = [];
    for (let item of obj.datas) {
      if (item?.data) {
        if (!isAd(item?.data)) {
          if (item?.data?.comment_bubble) {
            delete item.data.comment_bubble; // 评论气泡
          }
          if (item?.data?.comment_bullet_screens_message) {
            delete item.data.comment_bullet_screens_message; // 评论弹幕
          }
          if (item?.data?.hot_icon) {
            delete item.data.hot_icon; // 热评小图标 弹幕 首评
          }
          if (item?.data?.vip_button) {
            delete item.data.vip_button; // 会员气泡按钮
          }
          // 微博伪装评论
          if (item?.data?.user) {
            removeAvatar(item?.data); // 头像挂件,关注按钮
            if (/(超话社区|微博)/.test(item?.data?.user?.name)) {
              continue;
            }
          }
          // 6为你推荐更多精彩内容 15过滤提示 41评论区氛围调查
          if ([6, 15, 41].includes(item?.type)) {
            continue;
          }
          if (item.hasOwnProperty("adType")) {
            continue;
          }
          newItems.push(item);
        }
      }
    }
    obj.datas = newItems;
  } else if (obj?.root_comments?.length > 0) {
    let newItems = [];
    for (let item of obj.root_comments) {
      if (!isAd(item)) {
        if (item?.comment_bubble) {
          delete item.comment_bubble; // 评论气泡 新版本
        }
        if (item?.data?.comment_bubble) {
          delete item.data.comment_bubble; // 评论气泡
        }
        if (item?.data?.comment_bullet_screens_message) {
          delete item.data.comment_bullet_screens_message; // 评论弹幕
        }
        if (item?.data?.hot_icon) {
          delete item.data.hot_icon; // 热评小图标 弹幕 首评
        }
        if (item?.data?.vip_button) {
          delete item.data.vip_button; // 会员气泡按钮
        }
        // 微博伪装评论
        if (item.user) {
          removeAvatar(item); // 头像挂件,关注按钮
          if (["超话社区", "微博视频"].includes(item?.user?.name)) {
            continue;
          }
        }
        newItems.push(item);
      }
    }
    obj.root_comments = newItems;
  } else if (obj?.comments?.length > 0) {
    let newItems = [];
    for (let item of obj.comments) {
      if (item?.reply_comment?.comment_badge) {
        delete item.reply_comment.comment_badge;
      }
      if (item?.user?.icons) {
        delete item.user.icons;
      }
      newItems.push(item);
    }
    obj.comments = newItems;
  }
  if (obj?.rootComment) {
    if (obj?.rootComment?.comment_bubble) {
      delete obj.rootComment.comment_bubble;
    }
  }
  if (obj?.status?.page_info) {
    removeVoteInfo(obj?.status); // 投票窗口
  }
} else if (url.includes("/2/container/asyn")) {
  if (obj?.items?.length > 0) {
    let newItems = [];
    for (let item of obj.items) {
      removeAvatar(item?.data); // 关注按钮
      if (/infeed_may_interest_in/.test(item?.itemId)) {
        // 你可能感兴趣的超话
        continue;
      }
      if (item?.itemId === null) {
        // 横版博主卡片
        continue;
      }
      if (item?.items?.length > 0) {
        let newII = [];
        for (let i of item.items) {
          removeAvatar(i?.data); // 背景卡片
          removeVoteInfo(i?.data); // 投票窗口
          if (i?.data?.itemid === "" && i?.data?.card_type === "22") {
            // 商家卡片
            continue;
          } else if (i?.data?.itemid === "Square_HotHuati" && i?.data?.card_type === 17) {
            // 热门话题
            continue;
          } else if (i?.data?.title === "品牌话题" && i?.data?.card_type === 101) {
            // 品牌话题
            continue;
          }
          newII.push(i);
        }
        item.items = newII;
      }
      newItems.push(item);
    }
    obj.items = newItems;
  }
} else if (url.includes("/2/flowlist")) {
  // 关注列表
  if (obj?.items?.length > 0) {
    for (let item of obj.items) {
      if (item?.items?.length > 0) {
        for (let i of item.items) {
          removeAvatar(i?.data); // 背景卡片
          removeVoteInfo(i?.data); // 投票窗口
        }
      }
    }
  }
  if (obj?.channelInfo?.channels?.length > 0) {
    let newTabs = [];
    for (let tab of obj.channelInfo.channels) {
      if (/_selfrecomm/.test(tab?.flowId)) {
        // 关注页推荐tab
        continue;
      } else if (/_chaohua/.test(tab?.flowId)) {
        // 关注页超话tab
        continue;
      } else {
        newTabs.push(tab);
      }
    }
    obj.channelInfo.channels = newTabs;
  }
} else if (url.includes("/2/flowpage")) {
  // 热搜列表
  if (obj?.items?.length > 0) {
    let newItems = [];
    for (let item of obj.items) {
      if (item?.data?.itemid === "hot-search-push-notice") {
        // 开启推送通知的提示
        continue;
      }
      if (item?.items?.length > 0) {
        let newII = [];
        for (let i of item.items) {
          if (i?.data.hasOwnProperty("promotion")) {
            // 热搜列表中的推广项目
            continue;
          } else if (/_img_search_stick/.test(i?.data?.pic)) {
            // 手动置顶的微博热搜
            continue;
          } else {
            newII.push(i);
          }
        }
        item.items = newII;
      }
      newItems.push(item);
    }
    obj.items = newItems;
  }
} else if (url.includes("/2/profile/container_timeline")) {
  if (obj?.loadedInfo?.follow_guide_info) {
    delete obj.loadedInfo.follow_guide_info; // 个人主页关注弹窗
  }
  // 个人主页信息流
  if (obj?.items?.length > 0) {
    let newItems = [];
    for (let item of obj.items) {
      if (item?.data?.left_hint?.[0]?.content === "全部微博(0)" && item?.data?.card_type === 216) {
        // 全部微博为0的博主
        break;
      } else if (/内容/.test(item?.data?.name) && item?.data?.card_type === 58) {
        // 个人微博页刷完后的推荐微博
        break;
      } else {
        if (item?.category === "card") {
          // 58微博展示时间段提示 216筛选按钮
          if ([58, 216].includes(item?.data?.card_type)) {
            if (/没有公开博文，为你推荐以下精彩内容/.test(item?.data?.name)) {
              // 个人微博页刷完后的推荐信息流
              continue;
            }
          }
          newItems.push(item);
        } else if (item?.category === "group") {
          // 遍历group,保留置顶微博
          if (item?.header?.data?.icon) {
            delete item.header.data.icon; // 置顶微博背景图
          }
          if (item?.itemId?.includes("INTEREST_PEOPLE")) {
            // 可能感兴趣的人
            continue;
          }
          if (item?.profile_type_id === "weibo_cardpics") {
            // 近期热门 精选微博 那年今日等横版内容
            continue;
          }
          if (item?.items?.length > 0) {
            let newII = [];
            for (let ii of item.items) {
              if (ii?.category === "feed") {
                removeAvatar(ii?.data); // 头像挂件,关注按钮
                removeFeedAd(ii?.data); // 信息流推广
                removeVoteInfo(ii?.data); // 投票窗口
                // 评论指引
                if (ii?.data?.enable_comment_guide) {
                  ii.data.enable_comment_guide = false;
                }
                newII.push(ii);
              } else if (ii?.category === "card") {
                if ([10, 48, 176].includes(ii?.data?.card_type)) {
                  // 最近关注与互动过的博主
                  continue;
                }
                if (ii?.data?.rightImage) {
                  delete ii.data.rightImage; // 新版置顶微博皇冠
                }
                if (ii?.data?.backgroundImage) {
                  delete ii.data.backgroundImage; // 新版置顶微博背景图
                }
                newII.push(ii);
              }
            }
            item.items = newII;
          }
          newItems.push(item);
        } else if (item?.category === "feed") {
          if (!isAd(item?.data)) {
            removeFeedAd(item?.data); // 信息流推广
            removeVoteInfo(item?.data); // 投票窗口
            if (item?.data?.source?.includes("生日动态")) {
              // 移除生日祝福微博
              continue;
            }
            if (item?.data?.title?.text !== "热门" && item?.data?.title?.structs?.length > 0) {
              // 移除赞过的微博 保留热门内容
              continue;
            }
            newItems.push(item);
          }
        }
      }
    }
    obj.items = newItems;
  }
} else if (url.includes("/2/profile/dealatt")) {
  // 个人主页点击关注后展示菜单
  if (obj?.cards?.length > 0) {
    obj.cards = []; // 相关推荐卡片
  }
  if (obj?.toolbar_menus_new?.items?.length > 0) {
    let toolbar = obj.toolbar_menus_new;
    // 底部菜单
    let newTools = [];
    for (let item of toolbar.items) {
      if (item?.identifier === "recommend") {
        // 相关推荐
        continue;
      } else if (/reward_/.test(item?.identifier)) {
        // 赞赏
        continue;
      } else {
        newTools.push(item);
      }
    }
    toolbar.items = newTools;
  }
} else if (url.includes("/2/profile/me")) {
  // 我的页面
  if (obj?.vipHeaderBgImage) {
    delete obj.vipHeaderBgImage;
  }
  if (obj?.items?.length > 0) {
    let newItems = [];
    for (let item of obj.items) {
      let itemId = item.itemId;
      if (itemId === "profileme_mine") {
        if (item?.header) {
          if (item?.header?.vipView) {
            delete item.header.vipView;
          }
          if (item?.header?.vipCenter) {
            delete item.header.vipCenter;
          }
          if (item?.header?.vipIcon) {
            delete item.header.vipIcon;
          }
        }
        if (item?.items?.length > 0) {
          for (let d of item.items) {
            if (d.itemId === "mainnums_friends") {
              let s = d.click.modules[0].scheme;
              d.click.modules[0].scheme = s.replace("231093_-_selfrecomm", "231093_-_selffollowed");
            }
          }
        }
        newItems.push(item);
      } else if (itemId === "100505_-_top8") {
        if (item?.items?.length > 0) {
          item.items = item.items.filter(
            (i) =>
              i?.itemId === "100505_-_album" || // 我的相册
              i?.itemId === "100505_-_like" || // 赞/收藏
              i?.itemId === "100505_-_watchhistory" || // 浏览记录
              i?.itemId === "100505_-_draft" // 草稿箱
            // i?.itemId === "100505_-_pay" || // 我的钱包
            // i?.itemId === "100505_-_ordercenter" || // 我的订单
            // i?.itemId === "100505_-_productcenter" || // 创作中心
            // i?.itemId === "100505_-_promote" || // 广告中心
          );
        }
        newItems.push(item);
      } else if (itemId === "100505_-_manage") {
        if (item?.style) {
          delete item.style;
        }
        if (item?.images) {
          delete item.images; // 移除分隔符的点点点
        }
        newItems.push(item);
      } else if (itemId === "100505_-_manage2") {
        if (item?.footer) {
          delete item.footer; // 移除面板样式
        }
        if (item?.body) {
          delete item.body; // 移除框内推广
        }
        newItems.push(item);
      } else if (itemId === "100505_-_chaohua" || itemId === "100505_-_recentlyuser") {
        newItems.push(item);
      } else {
        // 移除其他推广
        continue;
      }
    }
    obj.items = newItems;
  }
} else if (url.includes("/2/profile/statuses/tab")) {
  if (obj?.cards?.length > 0) {
    let newCards = [];
    for (let card of obj.cards) {
      if (card?.card_group?.length > 0) {
        let newGroup = [];
        for (let group of card.card_group) {
          let cardType = group.card_type;
          // 22那年今天
          if (cardType === 22) {
            continue;
          }
          if (group?.mblog) {
            removeAvatar(group?.mblog); // 卡片挂件,关注按钮
            removeVoteInfo(group?.mblog); // 投票窗口
          }
          newGroup.push(group);
        }
        card.card_group = newGroup;
        newCards.push(card);
      } else {
        if (card?.mblog) {
          removeAvatar(card?.mblog); // 卡片挂件,关注按钮
          removeVoteInfo(card?.mblog); // 投票窗口
        }
        newCards.push(card);
      }
    }
    obj.cards = newCards;
  }
  if (obj?.cardlistInfo?.page_type === "08") {
    delete obj.cardlistInfo; // 我的热搜
  }
} else if (url.includes("/2/profile/userinfo")) {
  // 个人详情页
  if (obj?.header?.data?.userInfo?.avatar_extend_info) {
    delete obj.header.data.userInfo.avatar_extend_info; // 头像挂件
  }
  if (obj?.profileSkin?.data) {
    delete obj.profileSkin.data; // 全套个性皮肤
  }
  if (obj?.footer?.data) {
    let toolbar = obj.footer.data.toolbar_menus_new;
    // 底部菜单项目
    if (toolbar?.lottie_guide) {
      delete toolbar.lottie_guide; // 弹窗
    }
    if (toolbar?.servicePopup?.subData) {
      delete toolbar.servicePopup.subData; // 服务悬浮窗口
    }
    if (toolbar?.items?.length > 0) {
      let newTools = [];
      for (let item of toolbar.items) {
        if (item?.identifier === "recommend") {
          // 相关推荐
          continue;
        } else if (item?.identifier === "urge") {
          // 催更
          continue;
        } else if (/reward_/.test(item?.identifier)) {
          // 赞赏
          continue;
        } else {
          newTools.push(item);
        }
      }
      toolbar.items = newTools;
    }
  }
} else if (url.includes("/2/remind/unread_count")) {
  // v22：营销类红点归零（超话未读/红包/卡券/积分/借欠款等），真实消息未读保留
  try { stripUnreadDots(obj); } catch (e) {}
} else if (url.includes("/2/search/")) {
  // 搜索页信息流
  if (url.includes("container_timeline")) {
    if (obj?.loadedInfo) {
      delete obj.loadedInfo;
    }
    if (obj?.items?.length > 0) {
      let newItems = [];
      for (let item of obj.items) {
        if (item?.category === "feed") {
          if (!isAd(item?.data)) {
            removeFeedAd(item?.data); // 信息流推广
            newItems.push(item);
          }
        } else if (item?.category === "card") {
          // 19热议等tab 22商业推广 118横版广告图片 206,249横版视频广告 208实况热聊 217错过了热词 236微博趋势 261奥运滚动横幅
          if ([19, 22, 101, 118, 206, 208, 217, 236, 249, 261].includes(item?.data?.card_type)) {
            continue;
          } else if (item?.data?.itemid === "ads_slide") {
            // 商业推广 主图 附图
            continue;
          } else if (item?.data?.cate_id === "1114") {
            // 微博趋势标题
            continue;
          } else if (item?.data.hasOwnProperty("rank")) {
            // 奥运等排行榜
            continue;
          } else {
            newItems.push(item);
          }
        } else if (item?.category === "cell") {
          // 保留信息流分割线
          newItems.push(item);
        } else if (item?.category === "group") {
          if (item?.item_category === "insert_item") {
            // 信息流内部嵌入的“微博热搜”
            continue;
          } else {
            if (item?.items?.length > 0) {
              let newII = [];
              for (let ii of item.items) {
                // 118横版广告图片 182热议话题 217错过了热词 247横版视频广告 264微博趋势
                if ([101, 118, 182, 192, 217, 247, 264].includes(ii?.data?.card_type)) {
                  continue;
                } else if (ii?.data?.cate_id === "1114") {
                  // 微博趋势
                  continue;
                } else {
                  removeFeedAd(ii?.data);
                  newII.push(ii);
                }
              }
              item.items = newII;
            }
          }
          newItems.push(item);
        }
      }
      obj.items = newItems;
    }
  } else if (url.includes("finder")) {
    if (obj?.channelInfo?.channels?.length > 0) {
      let newChannels = [];
      for (let channel of obj.channelInfo.channels) {
        // 顶部标签栏 白名单
        if (["band_channel", "discover_channel", "trends_channel"].includes(channel?.key)) {
          let payload = channel.payload;
          if (payload) {
            if (payload?.loadedInfo) {
              // 去除搜索框填充词
              if (payload?.loadedInfo?.searchBarContent?.length > 0) {
                payload.loadedInfo.searchBarContent = [];
              }
              if (payload?.loadedInfo?.headerBack?.channelStyleMap) {
                delete payload.loadedInfo.headerBack.channelStyleMap; // 去除搜索背景图片
              }
              if (payload?.loadedInfo?.searchBarStyleInfo) {
                delete payload.loadedInfo.searchBarStyleInfo; // 搜索框样式
              }
            }
            if (payload?.items?.length > 0) {
              let newItems = [];
              for (let item of payload.items) {
                if (item?.category === "feed") {
                  if (!isAd(item?.data)) {
                    removeFeedAd(item.data); // 信息流推广
                    // removeAvatar(item.data); // 头像挂件
                    newItems.push(item);
                  }
                } else if (item?.category === "card") {
                  // 19热议等tab 22商业推广 118横版广告图片 206,249横版视频广告 208实况热聊 217错过了热词 236微博趋势 261奥运滚动横幅
                  if ([19, 22, 101, 118, 206, 208, 217, 236, 249, 261].includes(item?.data?.card_type)) {
                    continue;
                  } else if (item?.data?.itemid === "ads_slide") {
                    // 商业推广 主图 附图
                    continue;
                  } else if (item?.data?.cate_id === "1114") {
                    // 微博趋势标题
                    continue;
                  } else if (item?.data.hasOwnProperty("rank")) {
                    // 奥运等排行榜
                    continue;
                  } else {
                    newItems.push(item);
                  }
                } else if (item?.category === "cell") {
                  // 保留信息流分割线
                  newItems.push(item);
                } else if (item?.category === "group") {
                  if (item?.item_category === "insert_item") {
                    // 信息流内部嵌入的“个性化开关”
                    continue;
                  } else {
                    if (item?.items?.length > 0) {
                      let newII = [];
                      for (let ii of item.items) {
                        // 101信息流热搜卡片 118横版广告图片 182热议话题 192横版好看视频 217错过了热词 247横版视频广告 264微博趋势
                        if ([101, 118, 182, 192, 217, 247, 264].includes(ii?.data?.card_type)) {
                          continue;
                        } else if (ii?.data?.cate_id === "1114") {
                          // 微博趋势
                          continue;
                        } else {
                          removeFeedAd(ii?.data); // 头像挂件
                          newII.push(ii);
                        }
                      }
                      item.items = newII;
                    }
                  }
                  newItems.push(item);
                }
              }
              payload.items = newItems;
            }
          }
          newChannels.push(channel);
        } else {
          continue;
        }
      }
      obj.channelInfo.channels = newChannels;
    }
    if (obj?.channelInfo?.moreChannels) {
      // 更多版块
      delete obj.channelInfo.moreChannels;
    }
    if (obj?.header?.insert_data) {
      delete obj.header.insert_data;
    }
    if (obj?.header?.data?.items?.length > 0) {
      // 2025-01-24更新 新版本finder_window
      let newItems = [];
      for (let item of obj.header.data.items) {
        if (item?.category === "card") {
          if ([19, 22, 101, 118, 206, 208, 217, 236, 249, 261].includes(item?.data?.card_type)) {
            continue;
          }
          if (item?.data.hasOwnProperty("rank")) {
            // 各种赛事排行榜
            continue;
          }
        } else if (item?.category === "group") {
          if (item?.items?.length > 0) {
            let newII = [];
            for (let i of item.items) {
              if ([118, 182, 192, 217, 247, 264].includes(i?.data?.card_type)) {
                continue;
              } else {
                newII.push(i);
              }
            }
            item.items = newII;
          }
        }
        newItems.push(item);
      }
      obj.header.data.items = newItems;
    }
    // 删除「问智搜」入口卡片（原远程脚本漏处理的 picCard 型）
    // 字段：header.data.items[].items[] 中 type=picCard，
    //       picCard.hotPoints[].click.scheme 含 send_from=trending_discover_zhisou
    try { removeZhisouEntrance(obj.header, 0); } catch (e) {}
  }
} else if (url.includes("/2/searchall")) {
  if (obj?.header?.data) {
    // 商品推广头部淘宝跳转
    const items = ["bg_img", "background_scheme", "background_url"];
    for (let i of items) {
      delete obj.header.data[i];
    }
  }
  if (obj?.loadedInfo?.serviceMap?.layer) {
    delete obj.loadedInfo.serviceMap.layer; // 搜索结果 悬浮窗
  }
  if (obj?.footer) {
    // 讨论区动画
    if (obj?.footer?.data?.bg_lottie) {
      delete obj.footer.data.bg_lottie;
    }
    if (obj?.footer?.data?.bg_lottie_dark) {
      delete obj.footer.data.bg_lottie_dark;
    }
    if (obj?.footer?.data?.discuss_avatars) {
      delete obj.footer.data.discuss_avatars; // 进入讨论区气泡动画头像
    }
    if (obj?.footer?.data?.menus?.length > 0) {
      // 底部菜单
      obj.footer.data.menus = obj.footer.data.menus.filter((i) => !/\d+_ai\./.test(i?.pic));
    }
  }
  if (obj?.cards?.length > 0) {
    let newCards = [];
    for (let card of obj.cards) {
      if (card?.card_group?.length > 0) {
        let newGroup = [];
        for (let group of card.card_group) {
          if (group?.card_type === 22) {
            // 先筛选card_group里面的card_type
            // 横版广告图
            continue;
          } else if (group?.card_type === 42 && group?.title_extra_text === "广告") {
            // 推荐品牌广告
            continue;
          } else if (group?.card_type === 3 && group?.pics?.length > 0) {
            // 推荐品牌广告图
            continue;
          } else {
            if (group?.mblog) {
              // 有mblog字段的过滤广告
              if (!isAd(group?.mblog)) {
                if (group?.mblog?.title_source) {
                  delete group.mblog.title_source;
                }
                if (group?.mblog?.source_tag_struct) {
                  delete group.mblog.source_tag_struct;
                }
                if (group?.mblog?.extend_info) {
                  delete group.mblog.extend_info;
                }
                if (group?.mblog?.common_struct) {
                  delete group.mblog.common_struct; // 商品橱窗
                }
                removeAvatar(group?.mblog); // 头像挂件,关注按钮
                removeVoteInfo(group?.mblog); // 投票窗口
                // 新版热推
                if (group?.mblog?.is_ad === 1) {
                  continue;
                }
                newGroup.push(group);
              }
            } else {
              newGroup.push(group); // 没有mblog字段的全部推送
            }
          }
        }
        card.card_group = newGroup;
        newCards.push(card);
      } else {
        if (card?.mblog) {
          if (!isAd(card?.mblog)) {
            removeAvatar(card?.mblog); // 头像挂件,关注按钮
            if (card?.mblog?.title_source) {
              delete card.mblog.title_source;
            }
            if (card?.mblog?.source_tag_struct) {
              delete card.mblog.source_tag_struct;
            }
            if (card?.mblog?.extend_info) {
              delete card.mblog.extend_info;
            }
            if (card?.mblog?.common_struct) {
              delete card.mblog.common_struct; // 商品橱窗
            }
            removeVoteInfo(card?.mblog); // 投票窗口
            // 隐藏在 cards 里面的投票窗口
            if (card?.mblog?.page_info?.cards?.length > 0) {
              let page = card.mblog.page_info;
              for (let i of page.cards) {
                if (i?.media_info?.vote_info) {
                  delete i.media_info.vote_info;
                }
              }
            }
            newCards.push(card);
          }
        }
      }
    }
    obj.cards = newCards;
  }
  // 13.11.1版本obj下的cards变为了items 2023-11-26
  if (obj?.items?.length > 0) {
    let newItems = [];
    for (let item of obj.items) {
      if (!isAd(item?.data)) {
        if (item?.category === "feed") {
          removeFeedAd(item?.data); // 信息流推广
          removeVoteInfo(item?.data); // 投票窗口
          newItems.push(item);
        } else if (item?.category === "group") {
          if (item?.items?.length > 0) {
            let newII = [];
            for (let ii of item.items) {
              if (ii?.cate_id === "638" && ii?.readtimetype === "card") {
                // 大家都在问
                continue;
              } else {
                if (!isAd(ii?.data)) {
                  // removeAvatar(ii?.data);
                  removeFeedAd(ii?.data); // 商品橱窗
                  // 3推广卡片 17相关搜索 22广告图 25智搜总结 30推荐博主 42,236智搜问答 89商品推广视频 101大家都在问 206推广视频
                  if ([3, 17, 22, 30, 42, 89, 101, 206].includes(ii?.data?.card_type)) {
                    continue;
                  } else if (ii?.data?.card_type === 4 && ii?.data?.cate_id === "640") {
                    // 大家都在问
                    continue;
                  } else if (ii?.data?.card_type === 42 && ii?.data?.is_ads === true) {
                    // 商品推广desc
                    continue;
                  }
                  newII.push(ii);
                }
              }
            }
            item.items = newII;
          }
          newItems.push(item);
        } else {
          newItems.push(item);
        }
      }
    }
    obj.items = newItems;
  }
} else if (url.includes("/2/statuses/container_detail?")) {
  // 新版 微博详情页
  if (obj?.pageHeader?.data?.items?.length > 0) {
    let newItems = [];
    for (let item of obj.pageHeader.data.items) {
      if (item?.category === "card" && item?.data?.is_ad_card === 1) {
        // 底部卡片广告
        continue;
      } else if (item?.category === "card" && item?.data?.card_type === 227) {
        // 铁粉参与互动
        continue;
      } else if (item?.category === "group" && item?.items?.length > 0) {
        // 博主好物种草 关注推荐
        continue;
      } else if (item?.category === "wboxcard" && item?.data?.card_type === 236) {
        // 底部横版广告
        continue;
      } else if (item?.data?.itemid === "top_searching" && item?.data?.card_type === 248) {
        // 底部大家都在搜
        continue;
      } else {
        newItems.push(item);
      }
    }
    obj.pageHeader.data.items = newItems;
  }
  if (obj?.detailInfo?.extend?.follow_data) {
    // 关注弹窗
    delete obj.detailInfo.extend.follow_data;
  }
  if (obj?.detailInfo?.extend?.sharecontent) {
    // 微信领红包
    delete obj.detailInfo.extend.sharecontent;
  }
  // ai_search_share / reward_info 已由全局 stripAiSearchButton、stripRewardBadge 处理，此处不再重复
  // 详情页正文作者的身份标识（会员皇冠/粉丝牌等）需在此单独清理：
  // 全局 removeCommentBadges 的路径正则不含裸 container_detail，不补这一步会漏 mbtype/icons。
  // 复用白名单清理：user/author/mblog_user/reply_user 只保留昵称/头像/ID。
  try { removeCommentBadges(obj); } catch (e) {}
} else if (url.includes("/2/statuses/comments_expand_child")) {
  // 评论区更多回复 二级页面
  if (obj?.items?.length > 0) {
    for (let item of obj.items) {
      removeAvatar(item?.data); // 头像挂件,关注按钮
    }
  }
} else if (url.includes("/2/statuses/container_detail_comment")) {
  // 新版 微博评论区
  if (obj?.items?.length > 0) {
    let newItems = [];
    for (let item of obj.items) {
      if (item?.type !== "trend" && item?.type !== "comment_header_tip") {
        // 广告 铁粉标记
        if (item?.data) {
          removeAvatar(item?.data); // 头像挂件,关注按钮
          if (item?.data?.card_type === 236 || item?.data?.itemid === "ai_summary_entrance_real_show") {
            // 罗伯特总结
            continue;
          }
          if (item?.data?.comment_bubble) {
            delete item.data.comment_bubble; // 评论气泡
          }
          if (item?.data?.comment_bullet_screens_message) {
            delete item.data.comment_bullet_screens_message; // 评论弹幕
          }
          if (item?.data?.hot_icon) {
            delete item.data.hot_icon; // 热评小图标 弹幕 首评
          }
          if (item?.data?.vip_button) {
            delete item.data.vip_button; // 会员气泡按钮
          }
        }
        if (item?.items?.length > 0) {
          let newII = [];
          for (let ii of item.items) {
            if (ii?.data) {
              removeAvatar(ii?.data); // 头像挂件,关注按钮
              if (/微博智搜/.test(ii?.data?.user?.name)) {
                continue;
              }
              if (ii?.data?.comment_bubble) {
                delete ii.data.comment_bubble; // 评论气泡
              }
              if (ii?.data?.comment_bullet_screens_message) {
                delete ii.data.comment_bullet_screens_message; // 评论弹幕
              }
              if (ii?.data?.hot_icon) {
                delete ii.data.hot_icon; // 热评小图标 弹幕 首评
              }
              if (ii?.data?.vip_button) {
                delete ii.data.vip_button; // 会员气泡按钮
              }
            }
            newII.push(ii);
          }
          item.items = newII;
        }
        newItems.push(item);
      }
    }
    obj.items = newItems;
  }
} else if (url.includes("/2/statuses/container_timeline_hot")) {
  // 首页推荐tab信息流
  for (let s of ["ad", "advertises", "trends", "headers"]) {
    if (obj?.[s]) {
      delete obj[s];
    }
  }
  if (obj?.items?.length > 0) {
    let newItems = [];
    for (let item of obj.items) {
      if (!isAd(item?.data)) {
        if (item?.category === "feed") {
          removeFeedAd(item?.data); // 信息流推广
          removeVoteInfo(item?.data); // 投票窗口
          newItems.push(item);
        } else {
          // 移除其他推广
          continue;
        }
      }
    }
    obj.items = newItems;
  }
  if (obj?.statuses?.length > 0) {
    let newStatuses = [];
    for (let item of obj.statuses) {
      if (!isAd(item)) {
        removeFeedAd(item); // 信息流推广
        newStatuses.push(item);
      }
    }
    obj.statuses = newStatuses;
  }
} else if (url.includes("/2/statuses/container_timeline?") || url.includes("/2/statuses/container_timeline_unread")) {
  if (obj?.loadedInfo?.headers) {
    delete obj.loadedInfo.headers; // 首页关注tab信息流
  }
  if (obj?.common_struct) {
    delete obj.common_struct; // 商品橱窗
  }
  if (obj?.items?.length > 0) {
    let newItems = [];
    for (let item of obj.items) {
      if (!isAd(item?.data) && !isAd(item?.status)) {
        if (item?.category === "dynamic") {
          if (item?.status?.action_button_icon_dic) {
            delete item.status.action_button_icon_dic;
          }
          removeFeedAd(item?.status); // 信息流推广
          removeVoteInfo(item?.status); // 投票窗口
          if (item.status?.title?.structs) {
            // 移除 未关注人消息 (你关注的博主，他自己关注的别的博主的微博消息)
            continue;
          }
          // 快转内容
          if (item?.status?.screen_name_suffix_new?.length > 0) {
            if (item?.status?.screen_name_suffix_new?.[3]?.content === "快转了") {
              continue;
            }
          }
          // 美妆精选季
          if (item?.status?.title?.text?.includes("精选")) {
            continue;
          }
          // 未关注博主
          if (item?.status?.user?.following === false) {
            continue;
          }
          // 关闭关注推荐
          if (item?.status?.user?.unfollowing_recom_switch === 1) {
            item.status.user.unfollowing_recom_switch = 0;
          }
          // 博主top100
          if (item?.status?.tag_struct?.length > 0) {
            item.status.tag_struct = [];
          }
          newItems.push(item);
        } else if (item?.category === "feed") {
          if (item?.data?.action_button_icon_dic) {
            delete item.data.action_button_icon_dic;
          }
          removeFeedAd(item?.data); // 信息流推广
          removeVoteInfo(item?.data); // 投票窗口
          if (item.data?.title?.structs) {
            // 移除 未关注人消息 (你关注的博主，他自己关注的别的博主的微博消息)
            continue;
          }
          // 快转内容
          if (item?.data?.screen_name_suffix_new?.length > 0) {
            if (item?.data?.screen_name_suffix_new?.[3]?.content === "快转了") {
              continue;
            }
          }
          // 美妆精选季
          if (item?.data?.title?.text?.includes("精选")) {
            continue;
          }
          // 未关注博主
          if (item?.data?.user?.following === false) {
            continue;
          }
          // 关闭关注推荐
          if (item?.data?.user?.unfollowing_recom_switch === 1) {
            item.data.user.unfollowing_recom_switch = 0;
          }
          // 博主top100
          if (item?.data?.tag_struct?.length > 0) {
            item.data.tag_struct = [];
          }
          newItems.push(item);
        } else if (item?.category === "feedBiz") {
          newItems.push(item); // 管理特别关注按钮
        } else {
          // 移除其他推广
          continue;
        }
      }
    }
    obj.items = newItems;
  }
} else if (/\/2\/statuses\/container_timeline_topic(?:_hot)?\?/.test(url)) {
  // 超话信息流（tab 页）
  // 2026-12-05 17:02：原用 includes("/2/statuses/container_timeline_topic") 子串匹配，
  // 会把话题页 container_timeline_topicpage 一并捕获；但话题页 items 为 {data} 结构、不带 category，
  // 会被本分支的 category 分流整体丢弃，导致页面空白。现精确限定 _topic? 与 _topic_hot?，
  // topicpage 交给下方的独立广告过滤 + 白名单清理处理。
  if (obj?.header?.data?.follow_guide_info) {
    delete obj.header.data.follow_guide_info; // 底部弹出的关注按钮
  }
  if (obj?.items?.length > 0) {
    let newItems = [];
    for (let item of obj.items) {
      if (item?.category === "feed") {
        removeAvatar(item?.data); // 头像挂件,关注按钮
        if (!isAd(item?.data)) {
          if (item?.data?.title?.text?.includes("新人导师")) {
            // 萌新帖 互动赢新人导师
            delete item.data.title;
          }
          newItems.push(item);
        }
      } else if (item?.category === "card") {
        if ([4, 197, 236, 1012].includes(item?.data?.card_type)) {
          // 4你可能感兴趣的超话 197你可能感兴趣的超话 236壁纸故事 1012热门超话
          continue;
        } else {
          if (item?.data?.card_type === 31 && item?.data?.hotwords?.length > 0) {
            // 31 搜索框滚动热词
            item.data.hotwords = [];
          }
          if (item?.data?.card_type === 22 && item?.data.hasOwnProperty("card_ad_style")) {
            continue;
          }
          newItems.push(item);
        }
      } else if (item?.category === "group") {
        if (item?.style?.topHover) {
          delete item.style.topHover; // 空降发帖背景图
        }
        if (item?.items?.length > 0) {
          if (item?.itemId === null) {
            // 超话页顶部乱七八糟
            let newII = [];
            for (let ii of item.items) {
              if (ii?.data.hasOwnProperty("itemid")) {
                if (ii?.data?.itemid?.includes("mine_topics")) {
                  // 保留我的超话
                  newII.push(ii);
                } else if (ii?.data?.itemid?.includes("tab_search_input")) {
                  // 保留搜索框
                  if (ii?.data?.hotwords) {
                    ii.data.hotwords = [{ word: "搜索超话" }]; // 删除热搜词
                  }
                  newII.push(ii);
                } else if (ii?.data?.itemid?.includes("poiRankList")) {
                  newII.push(ii); // 保留地点超话 地标人气榜
                }
              } else {
                newII.push(ii); // 放行无itemid字段的内容
              }
              removeAvatar(ii?.data); // 头像挂件,关注按钮
            }
            item.items = newII;
          } else {
            let newII = [];
            for (let ii of item.items) {
              if (ii?.data) {
                if (ii?.data?.common_struct) {
                  delete ii.data.common_struct;
                }
                removeAvatar(ii?.data);
                if ([1008, 1024].includes(ii?.data?.card_type)) {
                  // 1008关注你感兴趣的超话 1024超话顶部发现
                  continue;
                } else {
                  newII.push(ii);
                }
              }
            }
            item.items = newII;
          }
        }
        if (item?.header?.arrayText?.contents?.length > 0) {
          // 你的好友也关注了
          continue;
        }
        newItems.push(item);
      } else {
        // 移除其他推广
        continue;
      }
    }
    obj.items = newItems;
  }
} else if (url.includes("/2/video/home_channels")) {
  // v22：视频页频道只留「推荐」，清红包配置与右上角入口按钮
  try { stripVideoChannels(obj); } catch (e) {}
} else if (url.includes("/2/video/flow_video_list") || url.includes("/2/video/flow_stream") || url.includes("/2/video/flow_stream_cache") || url.includes("/2/video/comment_half_screen")) {
  // v20：视频流/半屏评论区的推广位与商品橱窗
  if (Array.isArray(obj?.items)) {
    obj.items = obj.items.filter((item) => !isAd(item?.data));
    for (const item of obj.items) {
      if (item?.data) removeAvatar(item.data);
    }
  }
  if (Array.isArray(obj?.statuses)) {
    obj.statuses = obj.statuses.filter((item) => !isAd(item));
  }
  try { stripVideoCommerce(obj, 0); } catch (e) {}
} else if (url.includes("/2/video/tiny_stream_mid_detail")) {
  if (obj?.status?.video_info?.shopping?.length > 0) {
    // 带货
    obj.status.video_info.shopping = [];
  }
  if (obj?.status?.video_info?.bottom_banner) {
    // 大家都在搜
    obj.status.video_info.bottom_banner = {};
  }
  if (obj?.status?.video_info?.float_info) {
    // 悬浮窗
    obj.status.video_info.float_info = {};
  }
  try { stripVideoCommerce(obj, 0); } catch (e) {}
} else if (url.includes("/2/statuses/container_detail_forward")) {
  // v26：详情页转发区（原 weibo_ads.js 分支迁入）。保留 type === "forward" 的真实转发、去掉广告位；
  // 会员标识与 AI 入口由全局 stripMemberBadges / stripAiSearchButton 统一清理。
  if (Array.isArray(obj?.items)) {
    obj.items = obj.items.filter((item) => item && item.type === "forward");
  }
} else if (url.includes("/2/statuses/repost_timeline")) {
  // v26：转发列表页（原 rucu6_weibo.js 分支迁入）。hot_reposts（样式1）/ reposts（样式2）过滤广告；
  // 会员标识由全局 stripMemberBadges 清理。
  if (Array.isArray(obj?.hot_reposts)) {
    obj.hot_reposts = obj.hot_reposts.filter((item) => !isAd(item));
  }
  if (Array.isArray(obj?.reposts)) {
    obj.reposts = obj.reposts.filter((item) => !isAd(item));
  }
}
// ===== SlackOff 补强：身份标识清理（评论区/详情页/超话）=====
// 超话话题页 container_timeline_topicpage 由本脚本接管（此前交社区脚本，
// 社区脚本只按 mblogtypename 过滤广告、不清用户标识，故会员皇冠会漏出）。
// 处理顺序：先过滤话题页广告，再走白名单清理全部用户对象。
// 2026-12-05 17:02：v8 起话题页与超话 tab 分支彻底解耦，话题页只走本段逻辑，不再进 tab 的 category 分流。
if (url.includes("/2/statuses/container_timeline_topicpage") && Array.isArray(obj?.items)) {
  obj.items = obj.items.filter(item => !item.data || item.data.mblogtypename !== "广告");
}
if (/\/2\/(?:comments\/|statuses\/(?:comments_expand_child|container_detail_comment|container_detail_mix|container_timeline(?:_hot|_unread|_topic|_topicpage|_topic_hot|_topicpage_hot)?))/.test(url)) {
  try { removeCommentBadges(obj); } catch (e) {}
}
// v18：全局移除「解锁真爱粉徽章」赞赏分享条（详情页/信息流/长文/视频流通用）
try { stripRewardBadge(obj, 0); } catch (e) {}
// v19：移除卡片「…」菜单里的「问智搜」
try { stripAiMenuEntry(obj, 0); } catch (e) {}
// 2026-12-06 10:32：移除底栏「AI 智搜」按钮（详情页/评论区左下角红色图标）
try { stripAiSearchButton(obj, 0); } catch (e) {}
// 移除「听微博」入口（评论区/详情页）
// 实测字段：detailInfo.status.voice / detailInfo.extend.voice（含 voice_tags 男声/女声）
//           作者对象 user.audio_ability = 3 为开启标记，普通用户为 0。
if (/\/2\/statuses\/container_detail(?:_comment)?\?/.test(url)) {
  try { stripListenWeibo(obj, 0); } catch (e) {}
}
// v20：搜索页热搜广告位（finder / searchall 的 group 项）
if (url.includes("/2/search/") || url.includes("/2/searchall")) {
  try { stripAdHotwordItems(obj, 0); } catch (e) {}
}
// v21：品牌话题广告钩子（全接口生效，信息流/视频流/详情页通用）
try { stripDarwinTagAd(obj, 0); } catch (e) {}
// v22：推广追踪字段（promotion 落地页 / tail_incentives / ad_info）
try { stripPromotionTrace(obj, 0); } catch (e) {}
// v25：会员标识（全接口窄口径，覆盖搜索/视频/长文/用户主页）
try { stripMemberBadges(obj, 0); } catch (e) {}
$done({ body: JSON.stringify(obj) });

// v22：未读数红点清零
// 结构：顶层扁平数值（真实消息未读）、ext（扁平数值）、ext_new（{count,type,text,timestamp,weight}）。
// 依据抓包：仅清零 UNREAD_JUNK 内的键，attention_follower_cmt / cmt / dm 等真实未读保持原值。
function stripUnreadDots(obj) {
  if (!obj || typeof obj !== "object") return;
  const ext = obj.ext;
  if (ext && typeof ext === "object") {
    for (const k of Object.keys(ext)) {
      if (UNREAD_JUNK.has(k) && typeof ext[k] === "number") ext[k] = 0;
    }
  }
  const extNew = obj.ext_new;
  if (extNew && typeof extNew === "object") {
    for (const k of Object.keys(extNew)) {
      if (!UNREAD_JUNK.has(k)) continue;
      const v = extNew[k];
      if (!v || typeof v !== "object") continue;
      if (typeof v.count === "number") v.count = 0;
      for (const kk of Object.keys(v)) {
        if (kk !== "count") delete v[kk];
      }
    }
  }
}

// v22：视频页频道与红包
// 抓包 5730_8119_1796728168060：channels 3 个（播客/短剧/推荐）→ 仅留「推荐」；
// loadedInfo.redPacketInfo（视频红包）→ 清空；pageTitle 右上角 button_configs_right（视频号/找剧）→ 清空。
// 安全约束：识别不到「推荐」时整体不动，避免清空频道导致视频页空白。
function stripVideoChannels(obj) {
  if (!obj || typeof obj !== "object") return;
  const ci = obj.channelInfo;
  if (ci && Array.isArray(ci.channels)) {
    const kept = ci.channels.filter((c) => c && (c.title === "推荐" || c.name === "推荐"));
    if (kept.length > 0) ci.channels = kept;
  }
  const li = obj.loadedInfo;
  if (li && typeof li === "object" && li.redPacketInfo) li.redPacketInfo = {};
  const infos = obj.pageTitle && obj.pageTitle.data && obj.pageTitle.data.infos;
  if (infos && typeof infos === "object") {
    for (const k of Object.keys(infos)) {
      const it = infos[k];
      if (it && Array.isArray(it.button_configs_right)) it.button_configs_right = [];
    }
  }
}

// v22：推广追踪字段
// 抓包 5730_7971_1796728127849：promotion 清成 {monitor_url:[]}；tail_incentives / ad_info 直接删除。
// 仅在 promotion 带明确广告特征时清空，避免误伤其它业务中的同名对象。
function stripPromotionTrace(node, depth) {
  if (!node || typeof node !== "object" || depth > 25) return;
  if (Array.isArray(node)) {
    for (const it of node) stripPromotionTrace(it, depth + 1);
    return;
  }
  delete node.tail_incentives;
  delete node.ad_info;
  const p = node.promotion;
  if (p && typeof p === "object" && !Array.isArray(p)) {
    if (p.ad_source || p.adtype || p.dspid || p.monitor_url) {
      for (const k of Object.keys(p)) delete p[k];
      p.monitor_url = [];
    }
  }
  for (const k of Object.keys(node)) {
    const v = node[k];
    if (v && typeof v === "object") stripPromotionTrace(v, depth + 1);
  }
}

// 判断信息流是否为广告/热推。逐项对齐抓包中出现过的 8 个广告标记，勿随意合并语义。
function isAd(data) {
  if (!data) return false;
  if (AD_TITLES.includes(data.mblogtypename)) return true;
  if (data.readtimetype === "adMblog") return true;
  if (AD_TITLES.includes(data.promotion?.recommend)) return true;
  if (data.promotion?.type?.includes("ad")) return true;
  if (AD_TITLES.includes(data.content_auth_info?.content_auth_title)) return true;
  return data.ads_material_info?.is_ads === true;
}

// v20：搜索页热搜广告位。抓包字段：action_log.ext 含 cate_type:ads_hotword / is_ad_pos:1 / ads_word:
// 典型残留：#2026分析师大会#、#HMOS2026年度先锋榜发布#、#TGA2026微博投票#
function isAdHotwordItem(it) {
  const ext = it?.action_log?.ext;
  if (typeof ext !== "string") return false;
  return /cate_type(?::|%3A)ads_hotword|is_ad_pos(?::|%3A)1|ads_word/.test(ext);
}

function stripAdHotwordItems(node, depth) {
  if (!node || typeof node !== "object" || depth > 25) return;
  if (Array.isArray(node)) {
    for (let i = node.length - 1; i >= 0; i--) {
      if (isAdHotwordItem(node[i])) node.splice(i, 1);
      else stripAdHotwordItems(node[i], depth + 1);
    }
    return;
  }
  for (const k of Object.keys(node)) {
    if (node[k] && typeof node[k] === "object") stripAdHotwordItems(node[k], depth + 1);
  }
}

// v20：视频流商品橱窗/品牌广告。抓包字段：data.extend_info.shopwindow_cards / ad_semantic_brand
// darwin_tag_ad 由全局 stripDarwinTagAd 统一清理，此处不再重复删除。
function stripVideoCommerce(node, depth) {
  if (!node || typeof node !== "object" || depth > 25) return;
  if (Array.isArray(node)) {
    for (const it of node) stripVideoCommerce(it, depth + 1);
    return;
  }
  if (node.extend_info && typeof node.extend_info === "object") {
    delete node.extend_info.shopwindow_cards;
    delete node.extend_info.ad_semantic_brand;
  }
  if (node.video_info && Array.isArray(node.video_info.shopping)) {
    node.video_info.shopping = [];
  }
  for (const k of Object.keys(node)) {
    if (node[k] && typeof node[k] === "object") stripVideoCommerce(node[k], depth + 1);
  }
}

// v21：全局清除品牌话题广告钩子 extend_info.darwin_tag_ad
// 抓包实测：items[7].data.extend_info.darwin_tag_ad = {adid, oid}，挂在正常视频/微博上，
// 不影响正文与播放，只承载品牌话题投放，删除后无副作用。
function stripDarwinTagAd(node, depth) {
  if (!node || typeof node !== "object" || depth > 25) return;
  if (Array.isArray(node)) {
    for (const it of node) stripDarwinTagAd(it, depth + 1);
    return;
  }
  if (node.extend_info && typeof node.extend_info === "object") {
    delete node.extend_info.darwin_tag_ad;
  }
  for (const k of Object.keys(node)) {
    if (node[k] && typeof node[k] === "object") stripDarwinTagAd(node[k], depth + 1);
  }
}

// 移除头像挂件,关注按钮
function removeAvatar(data) {
  if (data?.block_card_bg) {
    delete data.block_card_bg;
  }
  if (data?.buttons) {
    delete data.buttons;
  }
  if (data?.cardid) {
    delete data.cardid;
  }
  if (data?.icons) {
    delete data.icons;
  }
  if (data?.mblog_buttons) {
    delete data.mblog_buttons; // 转发按钮图标
  }
  if (data?.pic_bg_new) {
    delete data.pic_bg_new;
  }
  if (data?.user?.avatargj_id) {
    delete data.user.avatargj_id;
  }
  if (data?.user?.avatar_extend_info) {
    delete data.user.avatar_extend_info;
  }
  if (data?.user?.cardid) {
    delete data.user.cardid;
  }
  if (data?.user?.icons) {
    delete data.user.icons;
  }
  if (data?.user?.mbtype) {
    delete data.user.mbtype; // 会员等级图标
  }
}

// 移除信息流关注按钮,推广,热评
function removeFeedAd(item) {
  removeAvatar(item); // 头像挂件,关注按钮
  if (item?.retweeted_status) {
    removeAvatar(item?.retweeted_status);
  }
  if (item?.action_button_icon_dic) {
    delete item.action_button_icon_dic; // 评论红包图标
  }
  if (item?.common_struct) {
    delete item.common_struct; // 商品橱窗
  }
  if (item?.comment_summary) {
    delete item.comment_summary; // 移除信息流中的热评
  }
  if (item?.extend_info) {
    delete item.extend_info; // 商品橱窗
  }
  if (item?.icons_material) {
    delete item.icons_material; // 评论红包图标
  }
  if (item?.semantic_brand_params) {
    delete item.semantic_brand_params; // 商品橱窗
  }
}

// 移除投票窗口
function removeVoteInfo(item) {
  if (item?.page_info?.media_info?.vote_info) {
    delete item.page_info.media_info.vote_info;
  }
}

// 移除「AI 智搜」浮标/入口：任意层级键名命中 AI_ENTRANCE_KEY 的节点删除
// （已知字段：status.bottom_bar_dyna.cell_item.ai_search、extend.ai_search_config/ai_search_share）。
// 布尔/数字开关置为关闭而不删除，避免客户端把「缺失」当成默认开启。
// 移除「解锁真爱粉徽章」赞赏条：status/extend 下的 reward_* 与 loyal_fans_guide_info 全删。
// 只删 reward_info 时客户端仍可凭 reward_exhibition_type / reward_scheme 重建该条。
function stripRewardBadge(node, depth) {
  if (!node || typeof node !== "object" || depth > 20) return;
  if (Array.isArray(node)) {
    for (const it of node) stripRewardBadge(it, depth + 1);
    return;
  }
  for (const k of Object.keys(node)) {
    if (/^reward_/i.test(k) || k === "loyal_fans_guide_info") {
      delete node[k];
      continue;
    }
    if (node[k] && typeof node[k] === "object") stripRewardBadge(node[k], depth + 1);
  }
}

// 移除卡片「…」菜单与搜索半屏底栏中的「问智搜」项：
// searchall / 信息流里 mblog_feed_back_menus[].data[] 存在
// {type:"mblog_menus_custom", mblog_menu_type:"ai_search_analysis", name:"问智搜"}。
function stripAiMenuEntry(node, depth) {
  if (!node || typeof node !== "object" || depth > 25) return;
  if (Array.isArray(node)) {
    for (let i = node.length - 1; i >= 0; i--) {
      const it = node[i];
      if (it && typeof it === "object" && !Array.isArray(it)) {
        const mt = it.mblog_menu_type;
        // 搜索页半屏底部链接：{title:"问智搜", type:"link", params:{scheme:"sinaweibo://search_redirect?..."}}
        const title = typeof it.title === "string" ? it.title : (typeof it.name === "string" ? it.name : "");
        const schemeStr = JSON.stringify(it.params || it.scheme || "");
        const isAiMenu = (typeof mt === "string" && /(?:ai[_-]?search|zhisou)/i.test(mt)) ||
          (it.type === "mblog_menus_custom" && /智搜/.test(title)) ||
          (/问?智搜/.test(title) && /zhisou|7892270010|search_redirect/i.test(schemeStr));
        if (isAiMenu) { node.splice(i, 1); continue; }
      }
      stripAiMenuEntry(it, depth + 1);
    }
    return;
  }
  for (const k of Object.keys(node)) {
    const v = node[k];
    if (v && typeof v === "object") stripAiMenuEntry(v, depth + 1);
  }
}

function isAiEntranceNode(it) {
  if (!it || typeof it !== "object" || Array.isArray(it)) return false;
  const t = it.type ?? it.itemid ?? it.itemId ?? it.style_name;
  if (typeof t !== "string" || !AI_TYPE_HINT.test(t)) return false;
  return !!(it.scheme || it.schema || it.icon || it.icon_url || it.action || it.button);
}

function stripAiSearchButton(node, depth) {
  if (!node || typeof node !== "object" || depth > 25) return;
  if (Array.isArray(node)) {
    for (let i = node.length - 1; i >= 0; i--) {
      if (isAiEntranceNode(node[i])) {
        node.splice(i, 1);
        continue;
      }
      stripAiSearchButton(node[i], depth + 1);
    }
    return;
  }
  // v30：液态底栏左侧浮动按钮（bottom_bar_dyna.cell_item，type 带 _floating_left_side）：
  // 保留按钮槽位（v28 去掉后缀会让液态底栏整体消失），不删 ai_search，
  // 图标换成 1x1 透明图、跳转置空；并删掉 category/itemExt，试探能否让客户端不画按钮胶囊。
  const keepAiBtn = !!node.ai_search && typeof node.ai_search === "object" && !Array.isArray(node.ai_search) &&
    typeof node.type === "string" && /_floating_(?:left|right)_side$/i.test(node.type);
  if (keepAiBtn) {
    node.ai_search.icon = AI_BLANK_ICON;
    node.ai_search.scheme = "";
    delete node.category;
    delete node.itemExt;
  }
  for (const k of Object.keys(node)) {
    if (keepAiBtn && k === "ai_search") continue;
    const v = node[k];
    if (AI_ENTRANCE_KEY.test(k) && !/(?:oid|_id)$/i.test(k)) {
      // 开关类字段置为关闭而非删除：删除可能触发客户端默认开启的逻辑
      if (typeof v === "boolean") { node[k] = false; continue; }
      if (typeof v === "number") { node[k] = 0; continue; }
      if (typeof v === "string") { delete node[k]; continue; }
      if (v !== null && typeof v === "object") { delete node[k]; continue; }
    }
    if (v && typeof v === "object") {
      if (isAiEntranceNode(v)) {
        delete node[k];
        continue;
      }
      stripAiSearchButton(v, depth + 1);
    }
  }
}

// 判断是否为「问智搜」入口卡片
// 特征：type = picCard，且 hotPoints[].click.scheme 含 send_from=trending_discover_zhisou
// 位置：search/finder 响应的 header.data.items[].items[] 中
function isZhisouCard(it) {
  if (!it || typeof it !== "object" || Array.isArray(it)) return false;
  if (it.type !== "picCard") return false;
  const pts = it?.picCard?.hotPoints;
  if (!Array.isArray(pts)) return false;
  for (const p of pts) {
    if (/trending_discover_zhisou/i.test(String(p?.click?.scheme || ""))) return true;
  }
  return false;
}

// 递归删除所有「问智搜」入口卡片（倒序遍历 splice，避免索引错位）
function removeZhisouEntrance(node, depth) {
  if (!node || typeof node !== "object" || depth > 8) return;
  if (Array.isArray(node)) {
    for (let i = node.length - 1; i >= 0; i--) {
      if (isZhisouCard(node[i])) {
        node.splice(i, 1);
        continue;
      }
      removeZhisouEntrance(node[i], depth + 1);
    }
    return;
  }
  for (const k of Object.keys(node)) {
    const v = node[k];
    if (v && typeof v === "object") removeZhisouEntrance(v, depth + 1);
  }
}

// v25：会员标识窄口径清理（全接口生效）
// 判据：节点带 screen_name，或同时带 id 与 profile_image_url，即视为用户对象。
// 昵称后缀 screen_name_suffix(_new) 可能挂在 mblog 上而非用户对象上，故不设前置条件单独删。
function stripMemberBadges(node, depth) {
  if (!node || typeof node !== "object" || depth > 25) return;
  if (Array.isArray(node)) {
    for (const it of node) stripMemberBadges(it, depth + 1);
    return;
  }
  const isUser = typeof node.screen_name === "string" || (node.id !== undefined && node.profile_image_url !== undefined);
  if (isUser) {
    for (const k of MEMBER_FIELDS) {
      if (k in node) delete node[k];
    }
  }
  delete node.screen_name_suffix;
  delete node.screen_name_suffix_new;
  for (const k of Object.keys(node)) {
    const v = node[k];
    if (v && typeof v === "object") stripMemberBadges(v, depth + 1);
  }
}

// 移除「猜你想搜」模块（发现页热搜）
// 原作仅过滤 cards[] 顶层的 card_type 17，card_group 内层与更深层嵌套会漏网。
// 本函数在 /2/cardlist 分支内对任意深度做兜底清理，判定依据：
//   1) card_type === 17（猜你想搜）或 58（搜索偏好设置）；
//   2) 节点标题/名称含「猜你想搜」。
// 仅在 cardlist 分支内调用，不影响超话广场等其它场景中 card_type 17 的语义。
function stripGuessSearch(node, depth) {
  if (!node || typeof node !== "object" || depth > 10) return;
  if (Array.isArray(node)) {
    for (let i = node.length - 1; i >= 0; i--) {
      const it = node[i];
      if (!it || typeof it !== "object") continue;
      if (it.card_type === 17 || it.card_type === 58 || /猜你想搜/.test(String(it.title || it.name || ""))) {
        node.splice(i, 1);
        continue;
      }
      stripGuessSearch(it, depth + 1);
    }
    return;
  }
  for (const k of Object.keys(node)) {
    const v = node[k];
    if (v && typeof v === "object") stripGuessSearch(v, depth + 1);
  }
}

// 移除「听微博」（TTS 朗读）入口
// 实测：detailInfo.status.voice / detailInfo.extend.voice 为语音配置（voice_tags 男声/女声），
//       作者对象 user.audio_ability 为能力等级（3=开启，普通用户 0）。
// 仅在 container_detail / container_detail_comment 分支内调用。
// 安全约束：仅当 voice 类对象不含真实音频地址时才删除，避免误伤语音微博本体。
function stripListenWeibo(node, depth) {
  if (!node || typeof node !== "object" || depth > 12) return;
  if (Array.isArray(node)) {
    for (const it of node) stripListenWeibo(it, depth + 1);
    return;
  }
  // 关闭朗读能力标记
  if (typeof node.audio_ability === "number" && node.audio_ability !== 0) {
    node.audio_ability = 0;
  }
  const AUDIO_SRC_KEYS = ["url", "src", "mp3", "audio", "audio_url", "voice_url", "play_url", "media_url", "mp3_url", "stream_url"];
  for (const k of ["voice", "voice_info", "tts", "read_aloud", "listen_config", "listen_entry"]) {
    const v = node[k];
    if (!v || typeof v !== "object") continue;
    const hasAudio = Object.keys(v).some((kk) => AUDIO_SRC_KEYS.includes(kk.toLowerCase()));
    if (!hasAudio) delete node[k];
  }
  for (const k of Object.keys(node)) {
    const v = node[k];
    if (v && typeof v === "object") stripListenWeibo(v, depth + 1);
  }
}
