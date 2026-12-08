// 2026-12-08 19:48  SlackOff  v23
//
// v23 在 v22 基础上新增一项（实验性，需实测确认类型映射）：
//  D) 分享面板裁剪：/2/client/sharetype 删除 shareSetting.shareItem[*].shareElements 中
//     type 属于 SHARE_DROP_TYPES 的项。默认取 1 / 2 / 3（常见约定为微信好友 / 朋友圈 / QQ），
//     但抓包响应只有 type 与 option，无任何名称或图标字段，映射未经证实。
//     若实测发现删错，只需调整 SHARE_DROP_TYPES 后重新发布，不影响其它功能。
//
// v22 在 v21 基础上合入抓包（341_1796728125435.zip，另一套插件的替换响应）中三项低风险改动：
//  A) 未读数红点：/2/remind/unread_count 的 ext / ext_new 中营销类红点归零
//     （超话未读、红包、卡券、借欠款、积分、feed_remind_bubble 等），真实消息未读不动；
//  B) 视频页：/2/video/home_channels 频道只保留「推荐」（去掉播客/短剧），
//     清空 loadedInfo.redPacketInfo（视频红包）与 pageTitle 右上角按钮组；
//  C) 推广追踪：带广告特征的 promotion 清空为 {monitor_url:[]}，并删除 tail_incentives / ad_info。
//  未采纳：AB 配置批量关闭 343 项（风险高，会牵连首页框架开关）；
//          分享面板裁剪（抓包中该插件未处理 sharetype，类型编号无实测证据）。
//
// v21 在 v20 基础上补一处（依据 2026-12-08 第二份抓包，609 条请求）：
//  D) 视频流品牌话题广告钩子：删除任意层级的 extend_info.darwin_tag_ad
//     （抓包实测 items[7].data.extend_info.darwin_tag_ad = {adid:150166815, oid:...}，
//      挂在正常视频上，v20 的 shopwindow_cards / ad_semantic_brand 清理覆盖不到）。
//
// v20 在 v19 基础上补三处（依据 2026-12-08 抓包）：
//  A) 搜索页热搜广告位：删除 action_log.ext 含 cate_type:ads_hotword / is_ad_pos:1 的 group 项；
//  B) 视频流商品橱窗：删除 extend_info.shopwindow_cards 与 ad_semantic_brand；
//  C) 配合插件层新增 ai.s.weibo.com/api/chat/pm/preload.json 请求空返回。
//
// 在原插件基础上做三类改动：
//  1) 身份标识：白名单只保留 ID/昵称/头像/主页，另保留 verified* 与 user_credit；
//     缺少 verified_type_ext / verified_level / user_credit 会把红V降级成黄V。
//  2) AI 入口：删除任意层级的 ai_search* 节点与「问智搜」菜单项，覆盖评论/详情/信息流/视频/搜索页。
//  3) 其他入口：「猜你想搜」（cardlist 17/58）、「听微博」（voice）、「解锁真爱粉徽章」（reward_*）。
// 约定：AI 键名正则必须在文件开头定义，否则 const 未初始化会被 try/catch 吞掉而静默失效。
const BADGE_FIELDS = ["comment_badge", "comment_badges", "badge", "badges", "badge_info", "badge_list", "user_badge", "icon_list", "icons", "icon", "icons_material", "membership", "member", "member_rank", "vip", "vip_type", "vip_level", "user_tag", "tag", "tags", "level", "credit", "screen_name_suffix_new", "screen_name_suffix", "name_suffix", "avatar_extend_info"];
// AI 入口键名（必须定义在主流程调用之前，否则 const 未初始化会被 catch 吞掉，静默失效）
// v15：由整串精确匹配改为前缀匹配，覆盖 ai_search_bar / ai_search_btn / ai_assistant_card 等变体；
//      值不再限定为对象（布尔=开关、数字=级别、字符串=样式名，均为入口控制字段）。
// v17：跳过 oid/_id 结尾的标识字段（如 video_summary.ai_summary_oid），避免删出残缺的 AI 总结卡片。
const AI_ENTRANCE_KEY = /^(?:ai[_-]?(?:search|assistant|entrance|entry|button|comment|chat|ask|summary|find|answer)|zhisou|smart[_-]?search|intelligent[_-]?search)/i;
// 节点自身的 type/itemid 命中 AI 特征且带跳转/图标字段时，判定为 AI 入口节点整体删除（兜底键名换位的情形）
const AI_TYPE_HINT = /(?:ai[_-]?(?:search|assistant|comment|chat|ask)|zhisou|smart[_-]?search)/i;
// 动态底栏的样式容器字段：这些不是按钮本体，若清空 AI 项后只剩它们，说明该容器已无实际按钮
const DYNA_CONTAINER_KEYS = new Set(["type", "category", "itemExt"]);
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
// v23：分享面板要删除的 type（实验性：抓包响应只有 type/option，映射未经证实，实测后再定）
const SHARE_DROP_TYPES = [1, 2, 3];
const USER_KEYS = ["user", "author", "mblog_user", "reply_user"];
const USER_KEEP = ["id", "uid", "user_id", "screen_name", "name", "nickname", "user_name", "profile_image_url", "profile_url", "verified", "verified_type", "verified_type_ext", "verified_level", "verified_reason", "user_credit"];
function pruneUserObject(u) {
  for (let k of Object.keys(u)) {
    if (USER_KEEP.indexOf(k) === -1) delete u[k];
  }
}
function removeCommentBadges(node, parentKey) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (let v of node) removeCommentBadges(v, parentKey);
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
    removeCommentBadges(node[k], k);
  }
}

const url = $request.url;
if (!$response) $done({});
if (!$response.body) $done({});
let body = $response.body;

// 微博详情页菜单配置
const itemMenusConfig = {
  creatortypeask: false, // 转发任务
  mblog_menus_apeal: true, // 申诉
  mblog_menus_avatar_widget: false, // 用此头像挂件
  mblog_menus_bullet_shield: true, // 屏蔽弹幕
  mblog_menus_card_bg: false, // 用此卡片背景
  mblog_menus_comment_manager: true, // 评论管理
  mblog_menus_copy_url: true, // 复制链接
  mblog_menus_custom: false, // 寄微博
  mblog_menus_delete: true, // 删除
  mblog_menus_edit: true, // 编辑
  mblog_menus_edit_history: true, // 编辑记录
  mblog_menus_edit_video: true, // 编辑视频
  mblog_menus_favorite: true, // 收藏
  mblog_menus_follow: true, // 关注
  mblog_menus_home: false, // 返回首页
  mblog_menus_long_picture: true, // 生成长图
  mblog_menus_modify_visible: true, // 设置分享范围
  mblog_menus_novelty: false, // 新鲜事投稿
  mblog_menus_open_reward: false, // 赞赏
  mblog_menus_popularize: false,
  mblog_menus_promote: false, // 推广
  mblog_menus_report: true, // 投诉
  mblog_menus_shield: true, // 屏蔽
  mblog_menus_sticking: true, // 置顶
  mblog_menus_video_feedback: false, // 播放反馈
  mblog_menus_video_later: false // 可能是稍后再看
};

if (url.includes("/interface/sdk/sdkad.php")) {
  // 开屏广告
  let obj = JSON.parse(body.substring(0, body.length - 2));
  if (obj?.needlocation) {
    obj.needlocation = false;
  }
  if (obj?.show_push_splash_ad) {
    obj.show_push_splash_ad = false;
  }
  if (obj?.background_delay_display_time) {
    obj.background_delay_display_time = 31536000; // 60 * 60 * 24 * 365 = 31536000
  }
  if (obj?.lastAdShow_delay_display_time) {
    obj.lastAdShow_delay_display_time = 31536000;
  }
  if (obj?.realtime_ad_video_stall_time) {
    obj.realtime_ad_video_stall_time = 0;
  }
  if (obj?.realtime_ad_timeout_duration) {
    obj.realtime_ad_timeout_duration = 0;
  }
  if (obj?.ads?.length > 0) {
    for (let item of obj.ads) {
      item.displaytime = 0;
      item.displayintervel = 31536000;
      item.allowdaydisplaynum = 0;
      item.begintime = "2040-01-01 00:00:00";
      item.endtime = "2040-01-01 23:59:59";
    }
  }
  $done({ body: JSON.stringify(obj) + "OK" });
} else {
  let obj = JSON.parse(body);
  if (url.includes("/2/client/sharetype")) {
    // v23：裁剪分享面板渠道（type 由 SHARE_DROP_TYPES 控制）
    try { stripShareTypes(obj); } catch (e) {}
  } else if (url.includes("/2/cardlist")) {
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
  } else if (url.includes("/2/checkin/show")) {
    // 首页签到
    if (obj?.show) {
      obj.show = 0;
    }
    if (obj?.show_time) {
      obj.show_time = 0;
    }
  } else if (url.includes("/2/client/publisher_list")) {
    // 首页右上角按钮
    if (obj?.elements?.length > 0) {
      obj.elements = obj.elements.filter((i) => ["写微博", "图片", "视频"].includes(i?.app_name));
    }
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
  } else if (url.includes("/2/direct_messages/user_list")) {
    if (obj?.user_list?.length > 0) {
      obj.user_list = obj.user_list.filter((i) => !["活动通知", "闪聊"].includes(i?.user?.name));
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
  } else if (url.includes("/2/groups/allgroups/v2")) {
    // 顶部tab
    if (obj?.pageDatas?.length > 0) {
      // homeFeed关注 homeHot推荐
      let newTabs = [];
      for (let item of obj.pageDatas) {
        if (item?.pageDataType === "homeExtend") {
          // 多余的推广tab 比如华为Mate60
          continue;
        } else {
          if (item?.categories?.length > 0) {
            let newCates = [];
            for (let i of item.categories) {
              if (i?.title === "默认分组") {
                if (i?.pageDatas?.length > 0) {
                  let newII = [];
                  for (let ii of i.pageDatas) {
                    if (["最新微博", "特别关注", "好友圈", "视频"].includes(ii?.title)) {
                      // 白名单列表
                      newII.push(ii);
                    } else {
                      continue;
                    }
                    if (ii?.title === "最新微博") {
                      ii.title = "微博";
                    }
                  }
                  i.pageDatas = newII;
                }
              }
              newCates.push(i);
            }
            item.categories = newCates;
          }
          newTabs.push(item);
        }
      }
      obj.pageDatas = newTabs;
    }
  } else if (url.includes("/2/messageflow/notice")) {
    // 消息动态页
    if (obj?.messages?.length > 0) {
      let newMsgs = [];
      for (let msg of obj.messages) {
        if (msg?.msg_card?.ad_tag) {
          continue;
        } else {
          newMsgs.push(msg);
        }
      }
      obj.messages = newMsgs;
    }
  } else if (url.includes("/2/page")) {
    // 搜索页列表,超话
    if (obj?.cards?.length > 0) {
      if (obj?.cards?.[0]?.card_group?.length > 0) {
        obj.cards[0].card_group = obj.cards[0].card_group.filter(
          (c) => !(c?.actionlog?.ext?.includes("ads_word") || c?.itemid?.includes("t:51") || c?.itemid?.includes("ads_word"))
        );
      }
      obj.cards = obj.cards.filter(
        (i) =>
          !(
            i?.itemid?.includes("feed_-_invite") || // 超话里的好友
            i?.itemid?.includes("infeed_friends_recommend") || // 好友关注
            i?.itemid?.includes("infeed_may_interest_in") || // 你可能感兴趣的超话
            i?.itemid?.includes("infeed_pagemanual3") || // 手动区域3
            i?.itemid?.includes("infeed_weibo_mall") || // 微博小店
            i?.mblog?.mblogtypename?.includes("广告")
          )
      );
    } else if (obj?.card_group?.length > 0) {
      obj.card_group = obj.card_group.filter((i) => i?.desc?.includes("你可能感兴趣的超话"));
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
  } else if (url.includes("/2/profile/dealatt") || url.includes("/2/friendships/")) {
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
  } else if (url.includes("/2/push/active")) {
    if (obj?.compose_add_guide) {
      delete obj.compose_add_guide; // 过期的情人节红包
    }
    // delete obj.feed_redpacket; // 首页右上角红包图标
    if (obj?.floating_windows_force_show) {
      delete obj.floating_windows_force_show; // 强制展示的悬浮窗
    }
    if (obj?.interceptad) {
      delete obj.interceptad; // 可能是首页签到弹窗
    }
    if (obj?.interceptad_cardlist) {
      delete obj.interceptad_cardlist; // 可能是首页签到弹窗
    }
    if (obj?.loginconfig) {
      delete obj.loginconfig; // 登录领红包
    }
    if (obj?.profile_lotties) {
      delete obj.profile_lotties; // 个人主页头像挂件素材
    }
    if (obj?.ug_red_paper) {
      delete obj.ug_red_paper; // 可能是首页签到弹窗
    }
    if (obj?.weibo_pic_banner) {
      delete obj.weibo_pic_banner; // 微博种草晒图
    }
    // 禁用所有的悬浮窗
    if (obj?.disable_floating_window) {
      obj.disable_floating_window = "1";
    }
    // 首页右上角红包图标
    if (obj?.feed_redpacket) {
      obj.feed_redpacket.starttime = "2208960000";
      obj.feed_redpacket.interval = "31536000";
      obj.feed_redpacket.endtime = "2209046399";
      if (obj?.feed_redpacket?.finish_icon) {
        delete obj.feed_redpacket.finish_icon;
      }
      if (obj?.feed_redpacket?.guide) {
        delete obj.feed_redpacket.guide;
      }
      if (obj?.feed_redpacket?.icon) {
        delete obj.feed_redpacket.icon;
      }
      if (obj?.feed_redpacket?.pre_icon) {
        delete obj.feed_redpacket.pre_icon;
      }
    }
    if (obj?.floating_window_for_live_streaming) {
      obj.floating_window_for_live_streaming = false;
    }
    if (obj?.floating_window_show_interval) {
      obj.floating_window_show_interval = 31536000;
    }
    if (obj?.floating_windows?.length > 0) {
      obj.floating_windows = obj.floating_windows.filter((i) => !/(?:^ad_?|red_pocket|ug_high_priority)/.test(i?.subtype));
    }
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
  } else if (url.includes("/2/shproxy/chaohua/discovery/searchactive")) {
    // 超话搜索页
    if (obj?.items?.length > 0) {
      // 1007 可能感兴趣的话题
      obj.items = obj.items.filter((i) => i?.data?.card_type !== 1007);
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
    // ===== SlackOff 补强：详情页正文用户身份标识（会员皇冠/博主等）=====
    // 原脚本此分支未对用户对象做标识清理，正文作者的 mbtype/icons 会漏出，
    // 而 /2/statuses/show 分支有 removeFeedAd 会清理，故同一微博不同入口表现不一。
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
  } else if (url.includes("/2/statuses/container_timeline_hot") || url.includes("/2/statuses/unread_hot_timeline")) {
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
  } else if (url.includes("/2/statuses/extend")) {
    // 微博详情页
    if (obj?.trend?.extra_struct?.extBtnInfo?.btn_picurl?.includes("ad")) {
      delete obj.trend;
    }
    if (obj.trend?.titles) {
      let title = obj.trend.titles.title;
      if (/(博主好物种草|相关推荐|专区)/.test(title)) {
        delete obj.trend;
      }
    }
    const item = [
      "bubble_guide_data", // 评论区弹窗
      "button_extra_info", // 推荐评论
      "display_info", // 二楼
      "extend_info", // 拓展卡片
      "floating_button", // 悬浮购物车按钮
      "follow_data", // 关注提醒
      "head_cards", // 超话投票
      "highlight", // 二楼
      "interaction_extra_info", // ai评论
      "page_alerts", // 超话新帖 新用户通知
      "reward_info", // 公益赞赏
      "source_tag_struct", // 二楼
      "top_cards" // 大家都在搜
    ];
    if (obj) {
      item.forEach((i) => {
        delete obj[i];
      });
    }
    if (obj?.custom_action_list?.length > 0) {
      let newActions = [];
      for (let item of obj.custom_action_list) {
        let type = item.type;
        let add = itemMenusConfig[type];
        if (type === "mblog_menus_copy_url") {
          newActions.unshift(item);
        } else if (add) {
          newActions.push(item);
        }
      }
      obj.custom_action_list = newActions;
    }
    if (obj?.has_common_struct) {
      obj.has_common_struct = false; // 商品橱窗
    }
    if (obj?.enable_comment_guide) {
      obj.enable_comment_guide = false; // 评论指引
    }
  } else if (url.includes("/2/statuses/repost_timeline")) {
    // 评论详情页 转发区
    if (obj?.hot_reposts?.length > 0) {
      // 样式1
      let newReposts = [];
      for (let item of obj.hot_reposts) {
        if (!isAd(item)) {
          newReposts.push(item);
        }
      }
      obj.hot_reposts = newReposts;
    }
    if (obj?.reposts?.length > 0) {
      // 样式2
      let newReposts = [];
      for (let item of obj.reposts) {
        if (!isAd(item)) {
          newReposts.push(item);
        }
      }
      obj.reposts = newReposts;
    }
  } else if (url.includes("/2/statuses/show")) {
    removeFeedAd(obj); // 信息流推广
    // 循环引用中的商品橱窗
    if (obj?.text) {
      removeFeedAd(obj.text); // 信息流推广
    }
    if (obj?.reward_info) {
      delete obj.reward_info; // 赞赏信息
    }
    // 投票窗口
    removeVoteInfo(obj);
  } else if (url.includes("/2/video/home_channels")) {
    // v22：视频页频道只留「推荐」，清红包配置与右上角入口按钮
    try { stripVideoChannels(obj); } catch (e) {}
  } else if (url.includes("/2/video/full_screen_stream")) {
    // 视频页
    if (obj?.statuses?.length > 0) {
      let newStatuses = [];
      for (let item of obj.statuses) {
        if (!isAd(item)) {
          removeAvatar(item);
          if (item?.video_info?.tags?.length > 0) {
            // 投票
            item.video_info.tags = [];
          }
          newStatuses.push(item);
        }
      }
      obj.statuses = newStatuses;
    }
    try { stripVideoCommerce(obj, 0); } catch (e) {}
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
  } else if (url.includes("/2/video/tiny_stream_video_list")) {
    if (obj?.statuses?.length > 0) {
      obj.statuses = []; // 移除视频自动连播
      // obj.statuses = obj.statuses.filter((m) => !(m?.mblogtypename === "广告"));
    }
    if (obj?.tab_list?.length > 0) {
      obj.tab_list = [];
    }
  } else if (url.includes("/2/!/huati/discovery_home_bottom_channels")) {
    if (obj?.button_configs) {
      delete obj.button_configs; // 超话左上角,右上角图标
    }
    // 广场页
    if (obj?.channelInfo?.channel_list?.length > 0) {
      obj.channelInfo.channel_list = obj.channelInfo.channel_list.filter((t) => t?.title !== "广场");
    }
  } else if (url.includes("/aj/appicon/list")) {
    if (obj?.data?.list?.length > 0) {
      for (let item of obj.data.list) {
        if (item?.cardType) {
          item.cardType = 2;
        }
      }
    }
  } else if (url.includes("/v1/ad/preload") || url.includes("/v2/ad/preload")) {
    // 开屏广告
    if (obj?.ads?.length > 0) {
      for (let item of obj.ads) {
        item.start_time = 3818332800; // Unix 时间戳 2090-12-31 00:00:00
        item.end_time = 3818419199; // Unix 时间戳 2090-12-31 23:59:59
        item.daily_display_cnt = 50; // total_display_cnt: 50
        item.display_duration = 0;
      }
      if (obj?.ads?.creatives?.length > 0) {
        for (let item of obj.ads.creatives) {
          item.start_time = 3818332800; // Unix 时间戳 2090-12-31 00:00:00
          item.end_time = 3818419199; // Unix 时间戳 2090-12-31 23:59:59
          item.daily_display_cnt = 50; // total_display_cnt: 50
          item.display_duration = 0;
        }
      }
    }
  } else if (url.includes("/wbapplua/wbpullad.lua") || url.includes("/preload/get_ad")) {
    // 开屏广告
    if (obj?.cached_ad?.ads?.length > 0) {
      for (let item of obj.cached_ad.ads) {
        item.show_count = 50;
        item.duration = 0; // 60 * 60 * 24 * 365 = 31536000
        item.start_date = 3818332800; // Unix 时间戳 2090-12-31 00:00:00
        item.end_date = 3818419199; // Unix 时间戳 2090-12-31 23:59:59
      }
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
  $done({ body: JSON.stringify(obj) });
}

// v23：分享面板裁剪
// 结构：shareSetting.shareItem[] 每项含 shareModule 与 shareElements[]；
// 元素只有 type 与 option，无名称/图标字段，故只能按 type 白名单裁剪。
// 仅过滤 shareElements 数组，保留 shareModule 分组与其余字段，避免客户端解析失败。
function stripShareTypes(obj) {
  const items = obj && obj.shareSetting && obj.shareSetting.shareItem;
  if (!Array.isArray(items)) return;
  for (const m of items) {
    if (!m || !Array.isArray(m.shareElements)) continue;
    m.shareElements = m.shareElements.filter((e) => !(e && SHARE_DROP_TYPES.indexOf(e.type) !== -1));
  }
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

// 判断信息流
function isAd(data) {
  if (data?.mblogtypename === "广告") {
    return true;
  }
  if (data?.mblogtypename === "热推") {
    return true;
  }
  if (data?.readtimetype === "adMblog") {
    return true;
  }
  if (data?.promotion?.recommend === "广告") {
    return true;
  }
  if (data?.promotion?.recommend === "热推") {
    return true;
  }
  if (data?.promotion?.type?.includes("ad")) {
    return true;
  }
  if (data?.content_auth_info?.content_auth_title === "广告") {
    return true;
  }
  if (data?.content_auth_info?.content_auth_title === "热推") {
    return true;
  }
  if (data?.ads_material_info?.is_ads === true) {
    return true;
  }
  return false;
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
// v21：追加 extend_info.darwin_tag_ad（品牌话题广告钩子，常挂在正常视频上）
function stripVideoCommerce(node, depth) {
  if (!node || typeof node !== "object" || depth > 25) return;
  if (Array.isArray(node)) {
    for (const it of node) stripVideoCommerce(it, depth + 1);
    return;
  }
  if (node.extend_info && typeof node.extend_info === "object") {
    delete node.extend_info.shopwindow_cards;
    delete node.extend_info.ad_semantic_brand;
    delete node.extend_info.darwin_tag_ad;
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
  for (const k of Object.keys(node)) {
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
  // 清理后若动态底栏只剩样式容器字段，整体移除：
  // 否则客户端仍会依据 type=...floating_left_side 渲染一个空按钮。
  const dyna = node.bottom_bar_dyna;
  if (dyna && typeof dyna === "object" && !Array.isArray(dyna)) {
    const cells = dyna.cell_item;
    if (cells && typeof cells === "object" && !Array.isArray(cells)) {
      const rest = Object.keys(cells).filter((x) => !DYNA_CONTAINER_KEYS.has(x));
      if (rest.length === 0) delete node.bottom_bar_dyna;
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
