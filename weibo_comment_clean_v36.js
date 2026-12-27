// 2026-12-27  v36（发现页搜索框彻底去掉：finder 响应 channels[].serviceConfig.searchBarContent
//   .isDisable 置 1 禁用搜索框本体，并删 loadedInfo.headerBack 各变体的 searchBarStyle；
//   此前只清了填充词 searchBarContent 与键名对不上的 searchBarStyleInfo，搜索框时有时无。
//   theme.squareSearchRefresh / channelConfig.searchbar_refresh_config 是刷新配置、不动，
//   若真机仍显示再处理这两处。字段不存在时不新增结构。余同 v35）
// 2026-12-23  v35（新增 7 个插件 argument 开关，默认全开，行为与 v34 一致；关掉对应项恢复原样）
//   开关：badge 会员徽章清理 / ai AI 浮标与问智搜 / listen 听微博 / guess 猜你想搜 /
//         reward 解锁真爱粉徽章 / unread 营销红点 / video 视频页净化（频道/红包）。
//   去广告、开屏拦截、推广追踪字段不设开关，始终开启。
//
// 职责：接管插件 [Script] 中指向本文件的 1 条合并规则，做去广告、清身份标识、去 AI 入口。
//   1) 身份标识：user/author/mblog_user/reply_user 只保留 ID/昵称/头像/主页，
//      另保留 verified* 与 user_credit——缺少 verified_type_ext / verified_level / user_credit
//      会把红 V 降级成黄 V，故这三项必须留在白名单内；白名单另保留 idstr/following/follow_me。
//   2) AI 入口：删除任意层级的 ai_search* 节点、「问智搜」菜单与卡片、底栏 AI 按钮。
//   3) 其他入口：「猜你想搜」（cardlist 17/58）、「听微博」（voice）、「解锁真爱粉徽章」（reward_*）、
//      未读数营销红点、视频页播客/短剧频道与红包、品牌话题钩子 darwin_tag_ad、推广追踪字段。
//
// 安全约束（勿回退）：
//   * 会员清理窄口径：removeCommentBadges/stripMemberBadges 不删 level/tag/icon 等功能字段，
//     会员 icons 由用户白名单与 stripMemberBadges 负责。
//   * 视频频道识别不到「推荐」时整体不动；听微博含真实音频 URL 时不删。
//   * 评论区液态底栏：保留 bottom_bar_dyna 外壳仅删 ai_search，并去 cell_item.type 的
//     _floating_left_side 后缀，避免底栏退回旧样式/留空白槽位。
//   * 主流程兜底：JSON 解析失败或分支抛错时不整响应放行，仍跑全局清理后 $done。
//
// 边界（勿再回头处理）：
//   * 已由插件内其它脚本接管的接口不在本文件处理——开屏广告、签到、发布按钮、分组 tab、
//     搜索页广告、friendships、详情页 extend/show、视频全屏流等，由 rucu6_weibo.js 负责。
//   * AB 配置批量关闭不采纳（牵连首页框架开关）；分享面板裁剪实测无效已撤回；
//     看图页分享图标由 App 本地渲染，改接口去不掉。
//
// 约定：AI 键名正则与常量必须在主流程之前定义，否则 const 未初始化会被 try/catch 吞掉而静默失效。

const BADGE_FIELDS = new Set(["comment_badge", "comment_badges", "badge", "badges", "badge_info", "badge_list", "user_badge", "icons_material", "membership", "member", "member_rank", "vip", "vip_type", "vip_level", "user_tag", "screen_name_suffix_new", "screen_name_suffix", "name_suffix", "avatar_extend_info"]);
// AI 入口键名（必须定义在主流程调用之前，否则 const 未初始化会被 catch 吞掉，静默失效）
// v15：由整串精确匹配改为前缀匹配，覆盖 ai_search_bar / ai_search_btn / ai_assistant_card 等变体；
//      值不再限定为对象（布尔=开关、数字=级别、字符串=样式名，均为入口控制字段）。
// v17：跳过 oid/_id 结尾的标识字段（如 video_summary.ai_summary_oid），避免删出残缺的 AI 总结卡片。
const AI_ENTRANCE_KEY = /^(?:ai[_-]?(?:search|assistant|entrance|entry|button|comment|chat|ask|summary|find|answer)|zhisou|smart[_-]?search|intelligent[_-]?search)/i;
// 节点自身的 type/itemid 命中 AI 特征且带跳转/图标字段时，判定为 AI 入口节点整体删除（兜底键名换位的情形）
const AI_TYPE_HINT = /(?:ai[_-]?(?:search|assistant|comment|chat|ask)|zhisou|smart[_-]?search)/i;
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
const USER_KEYS = new Set(["user", "author", "mblog_user", "reply_user"]);
const USER_KEEP_SET = new Set(["id", "idstr", "uid", "user_id", "following", "follow_me", "screen_name", "name", "nickname", "user_name", "profile_image_url", "profile_url", "verified", "verified_type", "verified_type_ext", "verified_level", "verified_reason", "user_credit"]);
// 头像挂件/关注按钮字段（removeAvatar）、信息流推广字段（removeFeedAd）
const AVATAR_FIELDS = ["block_card_bg", "buttons", "cardid", "icons", "mblog_buttons", "pic_bg_new"];
const AVATAR_USER_FIELDS = ["avatargj_id", "avatar_extend_info", "cardid", "icons", "mbtype"];
const FEED_AD_FIELDS = ["action_button_icon_dic", "common_struct", "comment_summary", "extend_info", "icons_material", "semantic_brand_params"];
// 「听微博」音频地址与入口字段
const AUDIO_SRC_KEYS = ["url", "src", "mp3", "audio", "audio_url", "voice_url", "play_url", "media_url", "mp3_url", "stream_url"];
const LISTEN_ENTRY_KEYS = ["voice", "voice_info", "tts", "read_aloud", "listen_config", "listen_entry"];
// 搜索/发现页/信息流广告卡片 card_type（多处复用）
const AD_CARD_TYPES = [19, 22, 101, 118, 206, 208, 217, 236, 249, 261];
const AD_GROUP_CARD_TYPES = [101, 118, 182, 192, 217, 247, 264];
const SEARCH_FIELDS = ["title_source", "source_tag_struct", "extend_info", "common_struct"];
// v35 开关解析：插件 [Argument] 以对象形式传入 $argument（switch 值为布尔）。
// 健壮性：$argument 缺失（null/undefined）、字符串（JSON 或 k=v&...）、格式异常时一律按默认全开，
// 绝不因开关解析失败挂脚本；decodeURIComponent 逐值 try/catch，避免裸 % 抛 URIError。
const OPT = (() => {
  const o = { badge: true, ai: true, listen: true, guess: true, reward: true, unread: true, video: true };
  try {
    let a = typeof $argument !== "undefined" ? $argument : null;
    if (typeof a === "string") {
      const t = a.trim();
      if (t.startsWith("{")) {
        try { a = JSON.parse(t); } catch (e) { a = null; }
      } else {
        const m = {};
        for (const pair of t.split("&")) {
          const i = pair.indexOf("=");
          if (i > 0) {
            let v = pair.slice(i + 1);
            try { v = decodeURIComponent(v); } catch (e) {}
            m[pair.slice(0, i)] = v;
          }
        }
        a = m;
      }
    }
    if (a && typeof a === "object") {
      for (const k of Object.keys(o)) {
        const v = a[k];
        if (v === false || v === 0 || v === "false" || v === "0") o[k] = false;
      }
    }
  } catch (e) {}
  return o;
})();
function deleteKeys(obj, keys) {
  if (!obj || typeof obj !== "object") return;
  for (const k of keys) delete obj[k];
}
// 字段存在且为真值时才删除（与原 if (o?.k) delete o.k 等价，保留 falsy 值原样）
function delIf(obj, key) {
  if (obj?.[key]) delete obj[key];
}
// 与原 for-of + push 等价的过滤（非数组可迭代值行为也一致，避免 .filter 抛错改变兜底路径）
function filterList(list, fn) {
  const out = [];
  for (const it of list) {
    if (fn(it)) out.push(it);
  }
  return out;
}
// 全局清理统一兜底：单项抛错不影响其余清理与 $done
function safe(fn, arg) {
  try { fn(arg); } catch (e) {}
}
// cards/card_group 两级结构过滤（cardlist、statuses/tab、searchall 共用）：
// groupFn/cardFn 返回 false 表示丢弃该项，副作用（清理 mblog 等）在回调内完成。
function filterCards(cards, groupFn, cardFn) {
  const out = [];
  for (const card of cards) {
    if (card?.card_group?.length > 0) {
      card.card_group = filterList(card.card_group, groupFn);
      out.push(card);
    } else if (cardFn(card)) {
      out.push(card);
    }
  }
  return out;
}
// 底部菜单过滤：去掉指定 identifier 与 reward_* 赞赏项
function filterToolbar(items, dropIds) {
  return items.filter((item) => !dropIds.includes(item?.identifier) && !(OPT.reward && /reward_/.test(item?.identifier)));
}
function pruneUserObject(u) {
  for (const k of Object.keys(u)) {
    if (!USER_KEEP_SET.has(k)) delete u[k];
  }
}
// 通用深度遍历：onObj 处理每个普通对象；onArr 返回 true 时把该数组项从父数组删除（倒序遍历）。
function walkDeep(node, depth, maxDepth, onObj, onArr) {
  if (!node || typeof node !== "object" || depth > maxDepth) return;
  if (Array.isArray(node)) {
    for (let i = node.length - 1; i >= 0; i--) {
      const it = node[i];
      if (onArr && it && typeof it === "object" && !Array.isArray(it) && onArr(it)) {
        node.splice(i, 1);
        continue;
      }
      walkDeep(it, depth + 1, maxDepth, onObj, onArr);
    }
    return;
  }
  if (onObj) onObj(node);
  for (const k of Object.keys(node)) {
    const v = node[k];
    if (v && typeof v === "object") walkDeep(v, depth + 1, maxDepth, onObj, onArr);
  }
}
// 评论区/详情页通用的气泡、弹幕、热评图标、会员气泡按钮清理
function stripCommentDecor(data) {
  deleteKeys(data, ["comment_bubble", "comment_bullet_screens_message", "hot_icon", "vip_button"]);
}
function removeCommentBadges(node) {
  if (!OPT.badge || !node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const v of node) removeCommentBadges(v);
    return;
  }
  for (const k of Object.keys(node)) {
    if (BADGE_FIELDS.has(k)) {
      delete node[k];
      continue;
    }
    if (USER_KEYS.has(k) && node[k] && typeof node[k] === "object" && !Array.isArray(node[k])) {
      pruneUserObject(node[k]);
      continue;
    }
    removeCommentBadges(node[k]);
  }
}

// search/container_timeline 与 search/finder 共用的一套信息流过滤。
function cleanSearchItems(items) {
  const newItems = [];
  for (const item of items) {
    if (item?.category === "feed") {
      if (!isAd(item?.data)) {
        removeFeedAd(item.data);
        newItems.push(item);
      }
    } else if (item?.category === "card") {
      if (AD_CARD_TYPES.includes(item?.data?.card_type) || item?.data?.itemid === "ads_slide" ||
          item?.data?.cate_id === "1114" || item?.data?.hasOwnProperty("rank")) continue;
      newItems.push(item);
    } else if (item?.category === "cell") {
      newItems.push(item);
    } else if (item?.category === "group") {
      if (item?.item_category === "insert_item") continue;
      if (item?.items?.length > 0) {
        item.items = item.items.filter((ii) => {
          if (AD_GROUP_CARD_TYPES.includes(ii?.data?.card_type) || ii?.data?.cate_id === "1114") return false;
          removeFeedAd(ii?.data);
          return true;
        });
      }
      newItems.push(item);
    }
  }
  return newItems;
}

function cleanSearchMblog(mblog) {
  deleteKeys(mblog, SEARCH_FIELDS);
  removeAvatar(mblog);
  removeVoteInfo(mblog);
}
// 高频组合：头像挂件+投票窗口 / 信息流推广+投票窗口
function cleanAvatarVote(data) {
  removeAvatar(data);
  removeVoteInfo(data);
}
function cleanFeedVote(data) {
  removeFeedAd(data);
  removeVoteInfo(data);
}

const url = $request.url;
// v33：解析与分支调度加兜底。非 JSON / 空响应直接放行；分支抛错时不整响应放行，
// 继续执行下方全局清理后统一 $done，避免单个字段结构变化导致去广告整体失效。
let obj = null;
try { obj = $response?.body ? JSON.parse($response.body) : null; } catch (e) { obj = null; }
if (!obj || typeof obj !== "object") {
  $done({});
} else {
try {
if (url.includes("/2/cardlist")) {
  delete obj?.top; // 发现页 趋势 顶部头图
  if (obj?.cards?.length > 0) {
    obj.cards = filterCards(obj.cards,
      (group) => {
        // 120,145 视频版块轮播图 192横版热门视频 6我的热搜 17猜你想搜 58搜索偏好设置
        if ((OPT.guess ? [120, 145, 192, 6, 17, 58] : [120, 145, 192, 6]).includes(group.card_type)) return false;
        if (group?.mblog) removeAvatar(group.mblog); // 卡片挂件,关注按钮
        return true;
      },
      (card) => {
        if (OPT.guess && [17, 58].includes(card.card_type)) return false; // 猜你想搜 / 搜索偏好设置
        if (card?.mblog) removeAvatar(card.mblog);
        return true;
      });
  }
  // 兜底：任意深度的「猜你想搜」节点（card_type 17 / 58 或标题含关键词）
  if (OPT.guess) safe(stripGuessSearch, obj);
} else if (url.includes("/2/comments/")) {
  // 评论区（v15：由 build_comments 放宽到 /2/comments/ 全部接口，
  // 不同入口（首页/关注/超话/发现）进入同一评论区时接口路径可能不同）
  if (obj?.datas?.length > 0) {
    obj.datas = filterList(obj.datas, (item) => {
      if (!item?.data || isAd(item.data)) return false;
      stripCommentDecor(item.data);
      // 微博伪装评论
      if (item.data.user) {
        removeAvatar(item.data); // 头像挂件,关注按钮
        if (/(超话社区|微博)/.test(item.data.user?.name)) return false;
      }
      // 6为你推荐更多精彩内容 15过滤提示 41评论区氛围调查
      if ([6, 15, 41].includes(item?.type)) return false;
      return !item.hasOwnProperty("adType");
    });
  } else if (obj?.root_comments?.length > 0) {
    obj.root_comments = filterList(obj.root_comments, (item) => {
      if (isAd(item)) return false;
      delete item.comment_bubble; // 评论气泡 新版本
      stripCommentDecor(item.data); // 气泡/弹幕/热评图标/会员气泡按钮
      // 微博伪装评论
      if (item.user) {
        removeAvatar(item); // 头像挂件,关注按钮
        if (["超话社区", "微博视频"].includes(item?.user?.name)) return false;
      }
      return true;
    });
  }
  // comments[].reply_comment.comment_badge 与 user.icons 由末尾 removeCommentBadges 统一处理。
  delete obj?.rootComment?.comment_bubble;
  if (obj?.status?.page_info) {
    removeVoteInfo(obj?.status); // 投票窗口
  }
} else if (url.includes("/2/container/asyn")) {
  if (obj?.items?.length > 0) {
    obj.items = filterList(obj.items, (item) => {
      removeAvatar(item?.data); // 关注按钮
      if (/infeed_may_interest_in/.test(item?.itemId)) return false; // 你可能感兴趣的超话
      if (item?.itemId === null) return false; // 横版博主卡片
      if (item?.items?.length > 0) {
        item.items = filterList(item.items, (i) => {
          cleanAvatarVote(i?.data); // 背景卡片,投票窗口
          if (i?.data?.itemid === "" && i?.data?.card_type === "22") return false; // 商家卡片
          if (i?.data?.itemid === "Square_HotHuati" && i?.data?.card_type === 17) return false; // 热门话题
          if (i?.data?.title === "品牌话题" && i?.data?.card_type === 101) return false; // 品牌话题
          return true;
        });
      }
      return true;
    });
  }
} else if (url.includes("/2/flowlist")) {
  // 关注列表
  if (obj?.items?.length > 0) {
    for (let item of obj.items) {
      if (item?.items?.length > 0) {
        for (let i of item.items) cleanAvatarVote(i?.data); // 背景卡片,投票窗口
      }
    }
  }
  if (obj?.channelInfo?.channels?.length > 0) {
    // 移除关注页推荐、超话 tab
    obj.channelInfo.channels = obj.channelInfo.channels.filter((tab) => !/_selfrecomm|_chaohua/.test(tab?.flowId));
  }
} else if (url.includes("/2/flowpage")) {
  // 热搜列表
  if (obj?.items?.length > 0) {
    obj.items = filterList(obj.items, (item) => {
      if (item?.data?.itemid === "hot-search-push-notice") return false; // 开启推送通知的提示
      if (item?.items?.length > 0) {
        item.items = filterList(item.items, (i) =>
          !i?.data?.hasOwnProperty("promotion") && // 热搜列表中的推广项目
          !/_img_search_stick/.test(i?.data?.pic)); // 手动置顶的微博热搜
      }
      return true;
    });
  }
} else if (url.includes("/2/profile/container_timeline")) {
  delIf(obj?.loadedInfo, "follow_guide_info"); // 个人主页关注弹窗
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
          // 个人微博页刷完后的推荐信息流（58/216 提示卡）
          if ([58, 216].includes(item?.data?.card_type) &&
              /没有公开博文，为你推荐以下精彩内容/.test(item?.data?.name)) {
            continue;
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
                cleanFeedVote(ii?.data); // 信息流推广,投票窗口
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
                if (OPT.badge) delIf(ii?.data, "rightImage"); // 新版置顶微博皇冠
                delIf(ii?.data, "backgroundImage"); // 新版置顶微博背景图
                newII.push(ii);
              }
            }
            item.items = newII;
          }
          newItems.push(item);
        } else if (item?.category === "feed") {
          if (!isAd(item?.data)) {
            cleanFeedVote(item?.data); // 信息流推广,投票窗口
            if (typeof item?.data?.source === "string" && item.data.source.includes("生日动态")) {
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
    // 底部菜单：移除相关推荐、赞赏
    toolbar.items = filterToolbar(toolbar.items, ["recommend"]);
  }
} else if (url.includes("/2/profile/me")) {
  // 我的页面
  if (OPT.badge) delIf(obj, "vipHeaderBgImage");
  if (obj?.items?.length > 0) {
    let newItems = [];
    for (let item of obj.items) {
      let itemId = item.itemId;
      if (itemId === "profileme_mine") {
        if (OPT.badge) for (const k of ["vipView", "vipCenter", "vipIcon"]) delIf(item?.header, k);
        if (item?.items?.length > 0) {
          for (let d of item.items) {
            if (d.itemId === "mainnums_friends") {
              const mod = d?.click?.modules?.[0];
              if (typeof mod?.scheme === "string") {
                mod.scheme = mod.scheme.replace("231093_-_selfrecomm", "231093_-_selffollowed");
              }
            }
          }
        }
        newItems.push(item);
      } else if (itemId === "100505_-_top8") {
        if (item?.items?.length > 0) {
          // 只保留相册/赞收藏/浏览记录/草稿箱
          item.items = item.items.filter((i) =>
            ["100505_-_album", "100505_-_like", "100505_-_watchhistory", "100505_-_draft"].includes(i?.itemId));
        }
        newItems.push(item);
      } else if (itemId === "100505_-_manage") {
        delIf(item, "style");
        delIf(item, "images"); // 移除分隔符的点点点
        newItems.push(item);
      } else if (itemId === "100505_-_manage2") {
        delIf(item, "footer"); // 移除面板样式
        delIf(item, "body"); // 移除框内推广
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
    obj.cards = filterCards(obj.cards,
      (group) => {
        if (group.card_type === 22) return false; // 那年今天
        if (group?.mblog) cleanAvatarVote(group.mblog); // 卡片挂件,关注按钮,投票窗口
        return true;
      },
      (card) => {
        if (card?.mblog) cleanAvatarVote(card.mblog);
        return true;
      });
  }
  if (obj?.cardlistInfo?.page_type === "08") {
    delete obj.cardlistInfo; // 我的热搜
  }
} else if (url.includes("/2/profile/userinfo")) {
  // 个人详情页
  if (OPT.badge) delIf(obj?.header?.data?.userInfo, "avatar_extend_info"); // 头像挂件
  delIf(obj?.profileSkin, "data"); // 全套个性皮肤
  if (obj?.footer?.data) {
    let toolbar = obj.footer.data.toolbar_menus_new;
    // 底部菜单项目
    delIf(toolbar, "lottie_guide"); // 弹窗
    delIf(toolbar?.servicePopup, "subData"); // 服务悬浮窗口
    if (toolbar?.items?.length > 0) {
      // 移除相关推荐、催更、赞赏
      toolbar.items = filterToolbar(toolbar.items, ["recommend", "urge"]);
    }
  }
} else if (url.includes("/2/remind/unread_count")) {
  // v22：营销类红点归零（超话未读/红包/卡券/积分/借欠款等），真实消息未读保留
  if (OPT.unread) safe(stripUnreadDots, obj);
} else if (url.includes("/2/search/")) {
  // 搜索页信息流
  if (url.includes("container_timeline")) {
    delIf(obj, "loadedInfo");
    if (obj?.items?.length > 0) {
      obj.items = cleanSearchItems(obj.items);
    }
  } else if (url.includes("finder")) {
    if (obj?.channelInfo?.channels?.length > 0) {
      // 顶部标签栏 白名单
      obj.channelInfo.channels = filterList(obj.channelInfo.channels, (channel) => {
        if (!["band_channel", "discover_channel", "trends_channel"].includes(channel?.key)) return false;
        // v36：禁用发现页搜索框本体（抓包 2026-12-27：填充词已清空但框仍显示，
        // 开关在 channel.serviceConfig.searchBarContent.isDisable，0=显示）。
        // 结构不存在时不新增；payload 下同名结构一并处理防位置漂移。
        for (const cfg of [channel?.serviceConfig, channel?.payload?.serviceConfig]) {
          const sbc = cfg?.searchBarContent;
          if (sbc && typeof sbc === "object") sbc.isDisable = 1;
        }
        let payload = channel.payload;
        if (payload) {
          if (payload?.loadedInfo) {
            // 去除搜索框填充词
            if (payload.loadedInfo.searchBarContent?.length > 0) {
              payload.loadedInfo.searchBarContent = [];
            }
            delIf(payload.loadedInfo.headerBack, "channelStyleMap"); // 去除搜索背景图片
            delIf(payload.loadedInfo, "searchBarStyleInfo"); // 搜索框样式（旧键名）
            // v36：实际样式在 headerBack.<变体>.searchBarStyle（default/dark 等），逐变体删除
            const headerBack = payload.loadedInfo.headerBack;
            if (headerBack && typeof headerBack === "object") {
              deleteKeys(headerBack, ["searchBarStyle"]);
              for (const variant of Object.values(headerBack)) {
                if (variant && typeof variant === "object") deleteKeys(variant, ["searchBarStyle"]);
              }
            }
          }
          if (payload?.items?.length > 0) {
            payload.items = cleanSearchItems(payload.items);
          }
        }
        return true;
      });
    }
    delIf(obj?.channelInfo, "moreChannels"); // 更多版块
    delIf(obj?.header, "insert_data");
    if (obj?.header?.data?.items?.length > 0) {
      // 2025-01-24更新 新版本finder_window
      obj.header.data.items = filterList(obj.header.data.items, (item) => {
        if (item?.category === "card") {
          if (AD_CARD_TYPES.includes(item?.data?.card_type)) return false;
          if (item?.data?.hasOwnProperty("rank")) return false; // 各种赛事排行榜
        } else if (item?.category === "group" && item?.items?.length > 0) {
          item.items = filterList(item.items, (i) => ![118, 182, 192, 217, 247, 264].includes(i?.data?.card_type));
        }
        return true;
      });
    }
    // 删除「问智搜」入口卡片（原远程脚本漏处理的 picCard 型）
    // 字段：header.data.items[].items[] 中 type=picCard，
    //       picCard.hotPoints[].click.scheme 含 send_from=trending_discover_zhisou
    if (OPT.ai) safe(removeZhisouEntrance, obj.header);
  }
} else if (url.includes("/2/searchall")) {
  if (obj?.header?.data) {
    // 商品推广头部淘宝跳转
    deleteKeys(obj.header.data, ["bg_img", "background_scheme", "background_url"]);
  }
  delIf(obj?.loadedInfo?.serviceMap, "layer"); // 搜索结果 悬浮窗
  if (obj?.footer) {
    // 讨论区动画
    for (const k of ["bg_lottie", "bg_lottie_dark", "discuss_avatars"]) delIf(obj?.footer?.data, k);
    if (obj?.footer?.data?.menus?.length > 0) {
      // 底部菜单
      if (OPT.ai) obj.footer.data.menus = obj.footer.data.menus.filter((i) => !/\d+_ai\./.test(i?.pic));
    }
  }
  if (obj?.cards?.length > 0) {
    obj.cards = filterCards(obj.cards,
      (group) => {
        // 22横版广告图 42推荐品牌广告 3推荐品牌广告图
        if (group?.card_type === 22) return false;
        if (group?.card_type === 42 && group?.title_extra_text === "广告") return false;
        if (group?.card_type === 3 && group?.pics?.length > 0) return false;
        if (!group?.mblog) return true; // 没有mblog字段的全部保留
        if (isAd(group.mblog)) return false;
        cleanSearchMblog(group.mblog);
        return true;
      },
      (card) => {
        if (!card?.mblog || isAd(card.mblog)) return false;
        cleanSearchMblog(card.mblog);
        // 隐藏在 cards 里面的投票窗口
        if (card.mblog?.page_info?.cards?.length > 0) {
          for (let i of card.mblog.page_info.cards) {
            if (i?.media_info?.vote_info) delete i.media_info.vote_info;
          }
        }
        return true;
      });
  }
  // 13.11.1版本obj下的cards变为了items 2023-11-26
  if (obj?.items?.length > 0) {
    let newItems = [];
    for (let item of obj.items) {
      if (!isAd(item?.data)) {
        if (item?.category === "feed") {
          cleanFeedVote(item?.data); // 信息流推广,投票窗口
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
                  removeFeedAd(ii?.data); // 商品橱窗
                  // 3推广卡片 17相关搜索 22广告图 25智搜总结 30推荐博主 42,236智搜问答 89商品推广视频 101大家都在问 206推广视频
                  if ([3, 17, 22, 30, 42, 89, 101, 206].includes(ii?.data?.card_type)) {
                    continue;
                  } else if (ii?.data?.card_type === 4 && ii?.data?.cate_id === "640") {
                    // 大家都在问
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
    obj.pageHeader.data.items = filterList(obj.pageHeader.data.items, (item) => !(
      (item?.category === "card" && (item?.data?.is_ad_card === 1 || item?.data?.card_type === 227)) || // 底部卡片广告/铁粉参与互动
      (item?.category === "group" && item?.items?.length > 0) || // 博主好物种草 关注推荐
      (item?.category === "wboxcard" && item?.data?.card_type === 236) || // 底部横版广告
      (item?.data?.itemid === "top_searching" && item?.data?.card_type === 248) // 底部大家都在搜
    ));
  }
  delIf(obj?.detailInfo?.extend, "follow_data"); // 关注弹窗
  delIf(obj?.detailInfo?.extend, "sharecontent"); // 微信领红包
  // ai_search_share / reward_info 已由全局 stripAiSearchButton、stripRewardBadge 处理，此处不再重复
  // 详情页正文作者的身份标识需在此单独清理：全局 removeCommentBadges 的路径正则不含裸
  // container_detail，不补这一步会漏 mbtype/icons。复用白名单清理。
  safe(removeCommentBadges, obj);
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
    obj.items = filterList(obj.items, (item) => {
      if (item?.type === "trend" || item?.type === "comment_header_tip") return false; // 广告 铁粉标记
      if (item?.data) {
        removeAvatar(item.data); // 头像挂件,关注按钮
        if (item.data.card_type === 236 || (OPT.ai && item.data.itemid === "ai_summary_entrance_real_show")) {
          return false; // 罗伯特总结
        }
        stripCommentDecor(item.data);
      }
      if (item?.items?.length > 0) {
        item.items = filterList(item.items, (ii) => {
          if (ii?.data) {
            removeAvatar(ii.data); // 头像挂件,关注按钮
            if (OPT.ai && /微博智搜/.test(ii.data.user?.name)) return false;
            stripCommentDecor(ii.data);
          }
          return true;
        });
      }
      return true;
    });
  }
} else if (url.includes("/2/statuses/container_timeline_hot")) {
  // 首页推荐tab信息流
  for (let s of ["ad", "advertises", "trends", "headers"]) {
    if (obj?.[s]) {
      delete obj[s];
    }
  }
  if (obj?.items?.length > 0) {
    obj.items = filterList(obj.items, (item) => {
      if (isAd(item?.data) || item?.category !== "feed") return false; // 广告/其他推广
      cleanFeedVote(item.data); // 信息流推广,投票窗口
      return true;
    });
  }
  if (obj?.statuses?.length > 0) {
    obj.statuses = filterList(obj.statuses, (item) => {
      if (isAd(item)) return false;
      removeFeedAd(item); // 信息流推广
      return true;
    });
  }
} else if (url.includes("/2/statuses/container_timeline?") || url.includes("/2/statuses/container_timeline_unread")) {
  delIf(obj?.loadedInfo, "headers"); // 首页关注tab信息流
  delIf(obj, "common_struct"); // 商品橱窗
  if (obj?.items?.length > 0) {
    let newItems = [];
    for (let item of obj.items) {
      if (!isAd(item?.data) && !isAd(item?.status)) {
        if (item?.category === "dynamic" || item?.category === "feed") {
          const st = item.category === "dynamic" ? item.status : item.data;
          cleanFeedVote(st); // 信息流推广（含评论红包图标）,投票窗口
          if (st?.title?.structs) {
            // 移除 未关注人消息 (你关注的博主，他自己关注的别的博主的微博消息)
            continue;
          }
          // 快转内容
          if (st?.screen_name_suffix_new?.[3]?.content === "快转了") {
            continue;
          }
          // 美妆精选季
          if (st?.title?.text?.includes("精选")) {
            continue;
          }
          // 未关注博主
          if (st?.user?.following === false) {
            continue;
          }
          // 关闭关注推荐
          if (st?.user?.unfollowing_recom_switch === 1) {
            st.user.unfollowing_recom_switch = 0;
          }
          // 博主top100
          if (st?.tag_struct?.length > 0) {
            st.tag_struct = [];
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
  delIf(obj?.header?.data, "follow_guide_info"); // 底部弹出的关注按钮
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
          if (item?.data?.card_type === 22 && item?.data?.hasOwnProperty("card_ad_style")) {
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
              if (ii?.data?.hasOwnProperty("itemid")) {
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
  if (OPT.video) safe(stripVideoChannels, obj);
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
  safe(stripVideoCommerce, obj);
} else if (url.includes("/2/video/tiny_stream_mid_detail")) {
  // shopping 由下方 stripVideoCommerce 统一清空
  if (obj?.status?.video_info?.bottom_banner) {
    // 大家都在搜
    obj.status.video_info.bottom_banner = {};
  }
  if (obj?.status?.video_info?.float_info) {
    // 悬浮窗
    obj.status.video_info.float_info = {};
  }
  safe(stripVideoCommerce, obj);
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
  safe(removeCommentBadges, obj);
}
} catch (e) {}
// v18：全局移除「解锁真爱粉徽章」赞赏分享条（详情页/信息流/长文/视频流通用）
if (OPT.reward) safe(stripRewardBadge, obj);
// v19：移除卡片「…」菜单里的「问智搜」
if (OPT.ai) safe(stripAiMenuEntry, obj);
// 2026-12-06 10:32：移除底栏「AI 智搜」按钮（详情页/评论区左下角红色图标）
if (OPT.ai) safe(stripAiSearchButton, obj);
// 移除「听微博」入口（评论区/详情页）
// 实测字段：detailInfo.status.voice / detailInfo.extend.voice（含 voice_tags 男声/女声）
//           作者对象 user.audio_ability = 3 为开启标记，普通用户为 0。
if (OPT.listen && /\/2\/statuses\/container_detail(?:_comment)?\?/.test(url)) {
  safe(stripListenWeibo, obj);
}
// v20：搜索页热搜广告位（finder / searchall 的 group 项）
if (url.includes("/2/search/") || url.includes("/2/searchall")) {
  safe(stripAdHotwordItems, obj);
}
// v21/v22：品牌话题广告钩子与推广追踪字段，共用一次全局遍历
safe(stripPromotionTrace, obj);
// v25：会员标识（全接口窄口径，覆盖搜索/视频/长文/用户主页）
if (OPT.badge) safe(stripMemberBadges, obj);
$done({ body: JSON.stringify(obj) });
}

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
      const v = extNew[k];
      if (!UNREAD_JUNK.has(k) || !v || typeof v !== "object") continue;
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
function stripPromotionTrace(node) {
  walkDeep(node, 0, 25, (o) => {
    delete o.tail_incentives;
    delete o.ad_info;
    if (o.extend_info && typeof o.extend_info === "object") delete o.extend_info.darwin_tag_ad;
    const p = o.promotion;
    if (p && typeof p === "object" && !Array.isArray(p) && (p.ad_source || p.adtype || p.dspid || p.monitor_url)) {
      for (const k of Object.keys(p)) delete p[k];
      p.monitor_url = [];
    }
  });
}

// 判断信息流是否为广告/热推。逐项对齐抓包中出现过的 8 个广告标记，勿随意合并语义。
function isAd(data) {
  if (!data || typeof data !== "object") return false;
  const promotionType = data.promotion?.type;
  return data.is_ad === 1 || data.is_ads === true ||
    AD_TITLES.includes(data.mblogtypename) ||
    data.readtimetype === "adMblog" ||
    AD_TITLES.includes(data.promotion?.recommend) ||
    (typeof promotionType === "string" && promotionType.includes("ad")) ||
    AD_TITLES.includes(data.content_auth_info?.content_auth_title) ||
    data.ads_material_info?.is_ads === true;
}

// v20：搜索页热搜广告位。抓包字段：action_log.ext 含 cate_type:ads_hotword / is_ad_pos:1 / ads_word:
// 典型残留：#2026分析师大会#、#HMOS2026年度先锋榜发布#、#TGA2026微博投票#
function isAdHotwordItem(it) {
  const ext = it?.action_log?.ext;
  if (typeof ext !== "string") return false;
  return /cate_type(?::|%3A)ads_hotword|is_ad_pos(?::|%3A)1|ads_word/.test(ext);
}

function stripAdHotwordItems(node) {
  walkDeep(node, 0, 25, null, isAdHotwordItem);
}

// v20：视频流商品橱窗/品牌广告。抓包字段：data.extend_info.shopwindow_cards / ad_semantic_brand
// darwin_tag_ad 由全局 stripPromotionTrace 统一清理，此处不再重复删除。
function stripVideoCommerce(node) {
  walkDeep(node, 0, 25, (o) => {
    if (o.extend_info && typeof o.extend_info === "object") {
      delete o.extend_info.shopwindow_cards;
      delete o.extend_info.ad_semantic_brand;
    }
    if (o.video_info && Array.isArray(o.video_info.shopping)) {
      o.video_info.shopping = [];
    }
  });
}

// 移除头像挂件,关注按钮
function removeAvatar(data) {
  if (!data || typeof data !== "object") return;
  // 关注按钮始终移除；头像挂件/皇冠等会员装饰随 badge 开关
  deleteKeys(data, OPT.badge ? AVATAR_FIELDS : ["buttons", "mblog_buttons"]);
  if (OPT.badge) deleteKeys(data.user, AVATAR_USER_FIELDS);
}

// 移除信息流关注按钮,推广,热评
function removeFeedAd(item) {
  if (!item || typeof item !== "object") return;
  removeAvatar(item); // 头像挂件,关注按钮
  if (item.retweeted_status) removeAvatar(item.retweeted_status);
  deleteKeys(item, FEED_AD_FIELDS);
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
function stripRewardBadge(node) {
  walkDeep(node, 0, 20, (o) => {
    for (const k of Object.keys(o)) {
      if (/^reward_/i.test(k) || k === "loyal_fans_guide_info") delete o[k];
    }
  });
}

// 移除卡片「…」菜单与搜索半屏底栏中的「问智搜」项：
// searchall / 信息流里 mblog_feed_back_menus[].data[] 存在
// {type:"mblog_menus_custom", mblog_menu_type:"ai_search_analysis", name:"问智搜"}。
function stripAiMenuEntry(node) {
  walkDeep(node, 0, 25, null, (it) => {
    const mt = it.mblog_menu_type;
    // 搜索页半屏底部链接：{title:"问智搜", type:"link", params:{scheme:"sinaweibo://search_redirect?..."}}
    const title = typeof it.title === "string" ? it.title : (typeof it.name === "string" ? it.name : "");
    const schemeStr = JSON.stringify(it.params || it.scheme || "");
    return (typeof mt === "string" && /(?:ai[_-]?search|zhisou)/i.test(mt)) ||
      (it.type === "mblog_menus_custom" && /智搜/.test(title)) ||
      (/问?智搜/.test(title) && /zhisou|7892270010|search_redirect/i.test(schemeStr));
  });
}

function isAiEntranceNode(it) {
  if (!it || typeof it !== "object" || Array.isArray(it)) return false;
  const t = it.type ?? it.itemid ?? it.itemId ?? it.style_name;
  if (typeof t !== "string" || !AI_TYPE_HINT.test(t)) return false;
  return !!(it.scheme || it.schema || it.icon || it.icon_url || it.action || it.button);
}

function stripAiSearchButton(node) {
  walkDeep(node, 0, 25, (o) => {
    for (const k of Object.keys(o)) {
      const v = o[k];
      if (AI_ENTRANCE_KEY.test(k) && !/(?:oid|_id)$/i.test(k)) {
        // 开关类字段置为关闭而非删除：删除可能触发客户端默认开启的逻辑
        if (typeof v === "boolean") { o[k] = false; continue; }
        if (typeof v === "number") { o[k] = 0; continue; }
        if (typeof v === "string" || (v !== null && typeof v === "object")) { delete o[k]; continue; }
      }
      if (v && typeof v === "object" && isAiEntranceNode(v)) delete o[k];
    }
    // v27/v28：保留 bottom_bar_dyna 样式外壳，仅删 ai_search 按钮；并把 cell_item.type 的
    // _floating_left_side 后缀去掉，让液态底栏不为 AI 按钮留空白槽位。
    const cells = o.bottom_bar_dyna?.cell_item;
    if (cells && typeof cells === "object" && !Array.isArray(cells) && typeof cells.type === "string") {
      cells.type = cells.type.replace(/_floating_(?:left|right)_side$/i, "");
    }
  }, isAiEntranceNode);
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
function removeZhisouEntrance(node) {
  walkDeep(node, 0, 8, null, isZhisouCard);
}

// v25：会员标识窄口径清理（全接口生效）
// 判据：节点带 screen_name，或同时带 id 与 profile_image_url，即视为用户对象。
// 昵称后缀 screen_name_suffix(_new) 可能挂在 mblog 上而非用户对象上，故不设前置条件单独删。
function stripMemberBadges(node) {
  walkDeep(node, 0, 25, (o) => {
    const isUser = typeof o.screen_name === "string" || (o.id !== undefined && o.profile_image_url !== undefined);
    if (isUser) deleteKeys(o, MEMBER_FIELDS);
    delete o.screen_name_suffix;
    delete o.screen_name_suffix_new;
  });
}

// 移除「猜你想搜」模块（发现页热搜）
// 原作仅过滤 cards[] 顶层的 card_type 17，card_group 内层与更深层嵌套会漏网。
// 本函数在 /2/cardlist 分支内对任意深度做兜底清理，判定依据：
//   1) card_type === 17（猜你想搜）或 58（搜索偏好设置）；
//   2) 节点标题/名称含「猜你想搜」。
// 仅在 cardlist 分支内调用，不影响超话广场等其它场景中 card_type 17 的语义。
function stripGuessSearch(node) {
  walkDeep(node, 0, 10, null, (it) =>
    it.card_type === 17 || it.card_type === 58 || /猜你想搜/.test(String(it.title || it.name || "")));
}

// 移除「听微博」（TTS 朗读）入口
// 实测：detailInfo.status.voice / detailInfo.extend.voice 为语音配置（voice_tags 男声/女声），
//       作者对象 user.audio_ability 为能力等级（3=开启，普通用户 0）。
// 仅在 container_detail / container_detail_comment 分支内调用。
// 安全约束：仅当 voice 类对象不含真实音频地址时才删除，避免误伤语音微博本体。
function stripListenWeibo(node) {
  walkDeep(node, 0, 12, (o) => {
    // 关闭朗读能力标记
    if (typeof o.audio_ability === "number" && o.audio_ability !== 0) o.audio_ability = 0;
    for (const k of LISTEN_ENTRY_KEYS) {
      const v = o[k];
      if (!v || typeof v !== "object") continue;
      const hasAudio = Object.keys(v).some((kk) => AUDIO_SRC_KEYS.includes(kk.toLowerCase()));
      if (!hasAudio) delete o[k];
    }
  });
}
