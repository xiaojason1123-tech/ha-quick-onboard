/**
 * Quick Onboard — Zero-token Local Smart Engine:
 * - Bilingual smart-home semantic dictionary + lightweight Chinese pinyin fallback
 * - Smart ASCII entity_id generator with whole-home collision avoidance
 * - Device type & role classifier
 * - Model-based PatternMemory (learns naming template, labels, and Assist preferences)
 * - Auto-numbering per room & comprehensive local suggestion builder
 */

import {
  ALWAYS_ON_LABEL_RE,
  AUTO_OFF_LABEL_RE,
  getDomain,
  getObjectId,
  isGenericDeviceName,
  isIdentifyEntity,
  isPrimaryControllable,
  isRelayLikeEntity,
  isWallSwitchOrPanelDevice,
} from "./constants.js";

export const SEMANTIC_DICT = [
  ["阳台卧室", "balcony_bedroom"],
  ["主卫生间", "master_bathroom"],
  ["客卫生间", "guest_bathroom"],
  ["无线开关", "wireless_switch"],
  ["墙壁开关", "wall_switch"],
  ["智慧面板", "smart_panel"],
  ["智能面板", "smart_panel"],
  ["开关面板", "switch_panel"],
  ["中枢网关", "hub"],
  ["智能门锁", "smart_lock"],
  ["扫地机器人", "vacuum"],
  ["空气净化器", "air_purifier"],
  ["加湿器", "humidifier"],
  ["除湿机", "dehumidifier"],
  ["洗碗机", "dishwasher"],
  ["洗衣机", "washer"],
  ["烘干机", "dryer"],
  ["热水器", "water_heater"],
  ["零冷水", "zero_cold_water"],
  ["晾衣架", "airer"],
  ["晾衣机", "airer"],
  ["摄像头", "camera"],
  ["摄像机", "camera"],
  ["梳妆台", "vanity"],
  ["衣柜灯", "wardrobe_light"],
  ["玄关灯", "entryway_light"],
  ["主电源", "power"],
  ["吸顶灯", "ceiling_light"],
  ["镜前灯", "mirror_light"],
  ["氛围灯", "ambient_light"],
  ["感应灯", "motion_light"],
  ["背景墙", "feature_wall"],
  ["电视墙", "tv_wall"],
  ["衣帽间", "closet"],
  ["卫生间", "bathroom"],
  ["洗手间", "bathroom"],
  ["储藏室", "storage"],
  ["储物间", "storage"],
  ["儿童房", "kids_room"],
  ["老人房", "parents_room"],
  ["洗衣房", "laundry"],
  ["影音室", "media_room"],
  ["健身房", "gym"],
  ["地下室", "basement"],
  ["办公室", "office"],
  ["工作间", "office"],
  ["温湿度", "climate_sensor"],
  ["扫地机", "vacuum"],
  ["落地灯", "floor_lamp"],
  ["线性灯", "linear_light"],
  ["轨道灯", "track_light"],
  ["格栅灯", "grille_light"],
  ["磁吸灯", "track_light"],
  ["飘窗", "bay_window"],
  ["吊柜", "cabinet"],
  ["客卫", "guest_bathroom"],
  ["次卫", "guest_bathroom"],
  ["主卫", "master_bathroom"],
  ["主卧", "master_bedroom"],
  ["次卧", "second_bedroom"],
  ["客卧", "guest_room"],
  ["卧室", "bedroom"],
  ["客厅", "living_room"],
  ["大厅", "living_room"],
  ["餐厅", "dining_room"],
  ["厨房", "kitchen"],
  ["书房", "study"],
  ["阳台", "balcony"],
  ["露台", "terrace"],
  ["门厅", "entryway"],
  ["玄关", "entryway"],
  ["入户", "entryway"],
  ["过厅", "foyer"],
  ["过道", "hallway"],
  ["走廊", "hallway"],
  ["楼梯", "stairs"],
  ["浴室", "bathroom"],
  ["车库", "garage"],
  ["花园", "garden"],
  ["院子", "yard"],
  ["阁楼", "attic"],
  ["灯带", "strip"],
  ["射灯", "spot"],
  ["筒灯", "downlight"],
  ["吊灯", "pendant"],
  ["台灯", "desk_lamp"],
  ["壁灯", "wall_light"],
  ["夜灯", "night_light"],
  ["主灯", "main_light"],
  ["顶灯", "ceiling_light"],
  ["吊顶", "ceiling"],
  ["照明", "light"],
  ["灯光", "light"],
  ["浴霸", "heater"],
  ["暖风", "heater"],
  ["换气", "exhaust"],
  ["排风", "exhaust"],
  ["空调", "ac"],
  ["新风", "fresh_air"],
  ["地暖", "floor_heating"],
  ["窗帘", "curtain"],
  ["纱帘", "sheer"],
  ["布帘", "drape"],
  ["卷帘", "blind"],
  ["百叶", "blind"],
  ["魔方", "cube"],
  ["墙壁", "wall"],
  ["中枢", "hub"],
  ["单键", "1gang"],
  ["双键", "2gang"],
  ["三键", "3gang"],
  ["四键", "4gang"],
  ["单控", "1gang"],
  ["双控", "2gang"],
  ["三控", "3gang"],
  ["开关", "switch"],
  ["面板", "panel"],
  ["继电器", "relay"],
  ["按钮", "button"],
  ["按键", "button"],
  ["门磁", "door_sensor"],
  ["窗磁", "window_sensor"],
  ["人体", "motion"],
  ["人在", "presence"],
  ["存在", "presence"],
  ["传感器", "sensor"],
  ["温度", "temperature"],
  ["湿度", "humidity"],
  ["光照", "illuminance"],
  ["水浸", "leak_sensor"],
  ["烟雾", "smoke_sensor"],
  ["燃气", "gas_sensor"],
  ["插座", "plug"],
  ["排插", "power_strip"],
  ["网关", "hub"],
  ["门锁", "lock"],
  ["冰箱", "fridge"],
  ["冷藏", "fridge"],
  ["冷冻", "freezer"],
  ["变温", "flex_zone"],
  ["进水", "inlet"],
  ["出水", "outlet"],
  ["电源", "power"],
  ["电视", "tv"],
  ["投影", "projector"],
  ["功放", "avr"],
  ["音响", "speaker"],
  ["音箱", "speaker"],
  ["沙发", "sofa"],
  ["床头", "bedside"],
  ["餐桌", "dining_table"],
  ["餐边柜", "sideboard"],
  ["书桌", "desk"],
  ["吧台", "bar"],
  ["橱柜", "cabinet"],
  ["衣柜", "wardrobe"],
  ["鞋柜", "shoe_cabinet"],
  ["镜柜", "mirror_cabinet"],
  ["鱼缸", "aquarium"],
  ["猫砂盆", "litter_box"],
  ["饮水机", "water_dispenser"],
  ["宠物", "pet"],
  ["电池", "battery"],
  ["电量", "battery"],
  ["功率", "power"],
  ["能耗", "energy"],
  ["通道", "ch"],
  ["左键", "left"],
  ["中键", "center"],
  ["右键", "right"],
  ["左路", "left"],
  ["中路", "center"],
  ["右路", "right"],
  ["识别", "identify"],
  ["侧面", "side"],
  ["风扇", "fan"],
  ["灯", "light"],
  ["北", "north"],
  ["南", "south"],
  ["东", "east"],
  ["西", "west"],
  ["左", "left"],
  ["中", "center"],
  ["右", "right"],
  ["上", "top"],
  ["下", "bottom"],
  ["前", "front"],
  ["后", "back"],
  ["内", "inner"],
  ["外", "outer"],
  ["一", "1"],
  ["二", "2"],
  ["三", "3"],
  ["四", "4"],
  ["五", "5"],
  ["六", "6"],
  ["七", "7"],
  ["八", "8"],
  ["九", "9"],
].sort((a, b) => b[0].length - a[0].length);

// Compact pinyin fallback for common home/room/furniture/location Hanzi not matched by SEMANTIC_DICT.
const PINYIN_FALLBACK = {
  客: "ke", 厅: "ting", 卧: "wo", 室: "shi", 书: "shu", 房: "fang", 厨: "chu", 卫: "wei",
  浴: "yu", 阳: "yang", 台: "tai", 玄: "xuan", 关: "guan", 门: "men", 窗: "chuang", 墙: "qiang",
  顶: "ding", 地: "di", 楼: "lou", 层: "ceng", 梯: "ti", 廊: "lang", 道: "dao", 间: "jian",
  主: "zhu", 次: "ci", 大: "da", 小: "xiao", 老: "lao", 儿: "er", 童: "tong", 宝: "bao",
  母: "mu", 婴: "ying", 茶: "cha", 酒: "jiu", 琴: "qin", 钢: "gang", 影: "ying", 音: "yin",
  衣: "yi", 帽: "mao", 鞋: "xie", 柜: "gui", 桌: "zhuo", 椅: "yi", 床: "chuang", 头: "tou",
  沙: "sha", 发: "fa", 镜: "jing", 盆: "pen", 池: "chi", 灶: "zao", 槽: "cao", 岛: "dao",
  吧: "ba", 边: "bian", 角: "jiao", 侧: "ce", 旁: "pang", 靠: "kao", 近: "jin", 远: "yuan",
  高: "gao", 低: "di", 暖: "nuan", 冷: "leng", 亮: "liang", 暗: "an", 彩: "cai", 白: "bai",
  黄: "huang", 蓝: "lan", 红: "hong", 绿: "lv", 紫: "zi", 粉: "fen", 黑: "hei", 灰: "hui",
  金: "jin", 银: "yin", 木: "mu", 水: "shui", 火: "huo", 风: "feng", 光: "guang", 电: "dian",
  气: "qi", 热: "re", 温: "wen", 湿: "shi", 压: "ya", 声: "sheng", 控: "kong", 感: "gan",
  应: "ying", 动: "dong", 静: "jing", 智: "zhi", 能: "neng", 备: "bei", 用: "yong", 常: "chang",
  供: "gong", 护: "hu", 离: "li", 家: "jia", 回: "hui", 睡: "shui", 眠: "mian", 起: "qi",
  夜: "ye", 晚: "wan", 早: "zao", 晨: "chen", 午: "wu", 日: "ri", 月: "yue", 星: "xing",
  空: "kong", 净: "jing", 化: "hua", 器: "qi", 机: "ji", 盒: "he", 线: "xian", 盒: "he",
  插: "cha", 座: "zuo", 排: "pai", 路: "lu", 键: "jian", 控: "kong", 遥: "yao", 幕: "mu",
  布: "bu", 纱: "sha", 帘: "lian", 卷: "juan", 折: "zhe", 推: "tui", 拉: "la", 滑: "hua",
  开: "kai", 合: "he", 锁: "suo", 铃: "ling", 像: "xiang", 摄: "she", 警: "jing", 报: "bao",
  烟: "yan", 雾: "wu", 燃: "ran", 漏: "lou", 浸: "jin", 鱼: "yu", 缸: "gang", 猫: "mao",
  狗: "gou", 宠: "chong", 花: "hua", 草: "cao", 园: "yuan", 院: "yuan", 车: "che", 库: "ku",
  仓: "cang", 储: "chu", 物: "wu", 杂: "za", 飘: "piao", 露: "lu", 阁: "ge", 庭: "ting",
  前: "qian", 后: "hou", 左: "zuo", 右: "you", 中: "zhong", 上: "shang", 下: "xia", 里: "li",
  外: "wai", 东: "dong", 南: "nan", 西: "xi", 北: "bei", 第: "di", 组: "zu", 区: "qu",
  号: "hao", 排: "pai", 列: "lie", 柱: "zhu", 梁: "liang", 槽: "cao", 龛: "kan", 壁: "bi",
  吊: "diao", 吸: "xi", 射: "she", 筒: "tong", 带: "dai", 轨: "gui", 磁: "ci", 格: "ge",
  栅: "zha", 追: "zhui", 洗: "xi", 烘: "hong", 干: "gan", 碗: "wan", 冰: "bing", 箱: "xiang",
  烤: "kao", 蒸: "zheng", 微: "wei", 波: "bo", 炉: "lu", 饮: "yin", 咖: "ka", 啡: "fei",
  扫: "sao", 拖: "tuo", 扇: "shan", 泵: "beng", 阀: "fa", 表: "biao", 屏: "ping", 幕: "mu",
  确: "que", 认: "ren",
};

export function transliterateToSlug(text) {
  let s = String(text || "").trim();
  if (!s) return "";
  for (const [cn, en] of SEMANTIC_DICT) {
    if (s.includes(cn)) s = s.split(cn).join(` ${en} `);
  }
  // Pinyin fallback for any remaining common Hanzi so information isn't silently dropped
  let expanded = "";
  for (const ch of s) {
    if (PINYIN_FALLBACK[ch]) {
      expanded += ` ${PINYIN_FALLBACK[ch]} `;
    } else {
      expanded += ch;
    }
  }
  s = expanded
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");
  const parts = s.split("_").filter(Boolean);
  const deduped = [];
  for (const p of parts) {
    if (deduped.length === 0 || deduped[deduped.length - 1] !== p) deduped.push(p);
  }
  return deduped.join("_");
}

export function buildSmartEntityId({
  entity,
  areaName,
  deviceName,
  suffixName,
  isSinglePrimary,
  takenIds,
  states = null,
}) {
  const domain = getDomain(entity.entity_id);
  const origObj = getObjectId(entity.entity_id);
  const areaSlug = transliterateToSlug(areaName);
  const devSlug = transliterateToSlug(deviceName);
  const sufSlug = transliterateToSlug(suffixName);

  const tokens = [];
  const pushTokens = (slug) => {
    if (!slug) return;
    for (const part of slug.split("_").filter(Boolean)) {
      const prev = tokens[tokens.length - 1];
      if (prev === part) continue;
      // Collapse stem + numbered stem (e.g. "switch" + "switch1" -> "switch" + "1")
      if (prev && part.startsWith(prev) && /^\d+$/.test(part.slice(prev.length))) {
        tokens.push(part.slice(prev.length));
        continue;
      }
      tokens.push(part);
    }
  };

  if (areaSlug && (!devSlug || !devSlug.startsWith(areaSlug))) pushTokens(areaSlug);
  pushTokens(devSlug);

  if (!isSinglePrimary) {
    if (sufSlug) {
      pushTokens(sufSlug);
    } else if (domain === "button" && isIdentifyEntity(entity, states)) {
      pushTokens("identify");
      const numMatch = String(entity.original_name || "").match(/[\(（]\s*(\d+)\s*[\)）]|\b(\d+)$/);
      const epNum = numMatch?.[1] || numMatch?.[2];
      if (epNum) pushTokens(epNum);
    } else {
      const origHint = transliterateToSlug(entity.original_name || "").replace(
        /^(lightbulb|dimmer|wall_switch)$/,
        ""
      );
      if (origHint) {
        pushTokens(origHint);
      } else {
        const tailMatch = origObj.match(
          /(side_\d+|button_\d+|switch_\d+|ch_?\d+|battery|temperature|humidity|illuminance|identify|light|heater|power|energy|\d+)$/i
        );
        if (tailMatch) pushTokens(tailMatch[1].toLowerCase());
      }
    }
  } else if (sufSlug) {
    pushTokens(sufSlug);
  }

  let base = tokens.join("_");
  if (!base) {
    base = origObj.toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "") || "device";
  }

  let candidate = `${domain}.${base}`;
  if (candidate !== entity.entity_id && takenIds.has(candidate)) {
    let idx = 2;
    while (
      takenIds.has(`${domain}.${base}_${idx}`) &&
      `${domain}.${base}_${idx}` !== entity.entity_id
    ) {
      idx += 1;
    }
    candidate = `${domain}.${base}_${idx}`;
  }
  return candidate;
}

/**
 * Infer a friendly localized device noun and semantic role from device metadata + entities + live states.
 */
export function inferDeviceType(device, entities, states = {}, lang = "zh") {
  const active = (entities || []).filter((e) => !e.disabled_by && !isIdentifyEntity(e, states));
  const domains = new Set(active.map((e) => getDomain(e.entity_id)));
  const raw = `${device?.name || ""} ${device?.model || ""} ${device?.manufacturer || ""} ${active
    .map((e) => `${e.entity_id} ${e.original_name || ""}`)
    .join(" ")}`.toLowerCase();

  const pick = (zh, en, role) => ({ noun: lang === "en" ? en : zh, role });

  if (domains.has("water_heater")) return pick("热水器", "Water Heater", "climate");
  if (domains.has("humidifier")) return pick("加湿器", "Humidifier", "climate");
  if (domains.has("climate")) {
    if (/bath|heater|浴霸|暖风/.test(raw)) return pick("浴霸", "Bath Heater", "climate");
    if (/floor|地暖/.test(raw)) return pick("地暖", "Floor Heating", "climate");
    return pick("空调", "AC", "climate");
  }
  if (domains.has("cover")) {
    if (/blind|roller|卷帘|百叶/.test(raw)) return pick("卷帘", "Blind", "cover");
    if (/sheer|纱帘/.test(raw)) return pick("纱帘", "Sheer Curtain", "cover");
    return pick("窗帘", "Curtain", "cover");
  }
  if (isWallSwitchOrPanelDevice(device, active, states)) {
    if (/panel|magicpad|面板/.test(raw)) return pick("智慧面板", "Smart Panel", "wall_switch");
    const relayCount = active.filter((e) => isRelayLikeEntity(e, device, active, states)).length;
    if (relayCount >= 3) return pick("三键开关", "3-Gang Switch", "wall_switch");
    if (relayCount === 2) return pick("双键开关", "2-Gang Switch", "wall_switch");
    return pick("墙壁开关", "Wall Switch", "wall_switch");
  }
  if (domains.has("light")) {
    const lightEnt = active.find((e) => getDomain(e.entity_id) === "light");
    const modes = states?.[lightEnt?.entity_id]?.attributes?.supported_color_modes || [];
    const dimmable = Array.isArray(modes) && modes.some((m) => m !== "onoff" && m !== "unknown");
    if (/strip|led|灯带/.test(raw)) return pick("灯带", "Light Strip", "ambient_light");
    if (/spot|downlight|射灯|筒灯/.test(raw)) return pick("射灯", "Spotlight", "main_light");
    if (/ceiling|吸顶|主灯/.test(raw)) return pick("吸顶灯", "Ceiling Light", "main_light");
    if (/dimmer/.test(raw)) return pick("调光灯", "Dimmer Light", dimmable ? "ambient_light" : "main_light");
    return pick("灯", "Light", dimmable ? "ambient_light" : "main_light");
  }
  if (domains.has("switch")) {
    const swCount = active.filter((e) => getDomain(e.entity_id) === "switch").length;
    if (/plug|outlet|socket|插座/.test(raw)) return pick("智能插座", "Smart Plug", "plug");
    if (swCount >= 3) return pick("三键开关", "3-Gang Switch", "wall_switch");
    if (swCount === 2) return pick("双键开关", "2-Gang Switch", "wall_switch");
    if (/wall|开关|relay/.test(raw)) return pick("墙壁开关", "Wall Switch", "wall_switch");
    return pick("开关", "Switch", "switch");
  }
  if (domains.has("lock")) return pick("智能门锁", "Smart Lock", "lock");
  if (domains.has("fan")) return pick("风扇", "Fan", "fan");
  if (domains.has("event")) {
    if (/cube|魔方/.test(raw)) return pick("魔方控制器", "Cube Controller", "wireless");
    return pick("无线开关", "Wireless Switch", "wireless");
  }
  if (domains.has("binary_sensor") || domains.has("sensor")) {
    if (/door|window|contact|门磁|窗磁/.test(raw)) return pick("门窗传感器", "Contact Sensor", "sensor");
    if (/motion|occupancy|presence|人体|人在/.test(raw)) return pick("人体传感器", "Motion Sensor", "sensor");
    if (/water|leak|水浸/.test(raw)) return pick("水浸传感器", "Leak Sensor", "sensor");
    if (/temp|humid|温湿度/.test(raw)) return pick("温湿度计", "Climate Sensor", "sensor");
    return pick("传感器", "Sensor", "sensor");
  }
  return pick("智能设备", "Smart Device", "other");
}

/**
 * Compute the next available sequential name in the same room (e.g., "客厅射灯 1" -> "客厅射灯 2",
 * or "主卧射灯1" -> "主卧射灯2" automatically respecting existing sibling spacing style).
 */
export function computeNextSequentialName({
  basePrefix,
  existingNames,
  preferNumbered = false,
  separator = null,
}) {
  const cleanBase = String(basePrefix || "").trim();
  if (!cleanBase) return "";

  const escaped = cleanBase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const exactRe = new RegExp(`^${escaped}$`, "i");
  const numRe = new RegExp(`^${escaped}(\\s*)(\\d+)$`, "i");

  let hasExact = false;
  let maxNum = 0;
  let spaceVotes = 0;
  let noSpaceVotes = 0;
  for (const name of existingNames || []) {
    const trimmed = String(name || "").trim();
    if (!trimmed) continue;
    if (exactRe.test(trimmed)) hasExact = true;
    const m = trimmed.match(numRe);
    if (m) {
      maxNum = Math.max(maxNum, Number(m[2]));
      if (m[1].length > 0) spaceVotes += 1;
      else noSpaceVotes += 1;
    }
  }

  let sep = separator;
  if (sep === null || sep === undefined) {
    if (noSpaceVotes > spaceVotes) sep = "";
    else sep = " ";
  }

  if (maxNum > 0) {
    return `${cleanBase}${sep}${maxNum + 1}`;
  }
  if (hasExact) {
    return `${cleanBase}${sep}2`;
  }
  return preferNumbered ? `${cleanBase}${sep}1` : cleanBase;
}

/**
 * Detect whether a device name starts with a DIFFERENT known area's name (prefix mismatch),
 * while safely ignoring substring areas when the device already starts with its own area name
 * (e.g., "阳台卧室墙壁开关" in "阳台卧室" will NOT falsely match "阳台").
 */
export function detectAreaNameMismatch(deviceName, currentAreaName, areas) {
  const dn = String(deviceName || "").trim();
  const curArea = String(currentAreaName || "").trim();
  if (!dn || !curArea || !Array.isArray(areas) || areas.length === 0) return null;

  const dnLow = dn.toLowerCase();
  if (dnLow.startsWith(curArea.toLowerCase())) return null;

  const candidates = areas
    .filter((a) => a?.name && String(a.name).trim() && String(a.name).trim().toLowerCase() !== curArea.toLowerCase())
    .sort((a, b) => String(b.name).trim().length - String(a.name).trim().length);

  for (const other of candidates) {
    const otherName = String(other.name).trim();
    if (dnLow.startsWith(otherName.toLowerCase())) {
      return {
        matchedAreaId: other.area_id,
        matchedAreaName: otherName,
      };
    }
  }
  return null;
}

/**
 * Replace a leading old area prefix in a device name with a new area name cleanly.
 */
export function replaceAreaPrefix(deviceName, oldAreaName, newAreaName) {
  const dn = String(deviceName || "").trim();
  const oldA = String(oldAreaName || "").trim();
  const newA = String(newAreaName || "").trim();
  if (!dn || !oldA || !newA) return dn;
  if (!dn.toLowerCase().startsWith(oldA.toLowerCase())) return dn;
  const rest = dn.slice(oldA.length);
  return `${newA}${rest}`;
}

/**
 * Build a collision-free sequential batch rename plan for multiple selected devices.
 * Template supports `{n}` (e.g. "客厅射灯{n}"); if omitted with >1 device, appends sequence automatically.
 */
export function buildBatchRenamePlan({
  devices,
  entitiesByDevice,
  areasById,
  template,
  startNum = 1,
  allEntities,
  states = null,
}) {
  const rawTpl = String(template || "").trim();
  if (!rawTpl || !Array.isArray(devices) || devices.length === 0) return [];

  const hasPlaceholder = rawTpl.includes("{n}");
  const sep = /[\u4e00-\u9fff]$/.test(rawTpl) ? "" : " ";
  const selectedIds = new Set(devices.map((d) => d.id));

  // Pre-seed taken entity IDs from all OTHER devices so renames never collide
  const takenIds = new Set();
  for (const e of allEntities || []) {
    if (!e.device_id || !selectedIds.has(e.device_id)) {
      takenIds.add(e.entity_id);
    }
  }

  const plan = [];
  let seq = Number.isFinite(Number(startNum)) ? Math.max(1, Math.round(Number(startNum))) : 1;

  for (const dev of devices) {
    const newName = hasPlaceholder
      ? rawTpl.replace(/\{n\}/g, String(seq))
      : devices.length === 1
      ? rawTpl
      : `${rawTpl}${sep}${seq}`;
    const oldName = (dev.name_by_user || dev.name || "").trim();
    const areaName = areasById?.get(dev.area_id)?.name || "";
    const devEnts = (entitiesByDevice?.get(dev.id) || []).filter((e) => !e.disabled_by);
    const primaries = devEnts.filter((e) => isPrimaryControllable(e, states));
    const isSinglePrimary = primaries.length === 1;

    const entityRenames = [];
    for (const ent of devEnts) {
      if (isIdentifyEntity(ent, states)) {
        takenIds.add(ent.entity_id);
        continue;
      }
      const nextId = buildSmartEntityId({
        entity: ent,
        areaName,
        deviceName: newName,
        suffixName: isSinglePrimary && primaries[0].entity_id === ent.entity_id ? "" : ent.name || "",
        isSinglePrimary: isSinglePrimary && !isIdentifyEntity(ent, states),
        takenIds,
        states,
      });
      takenIds.add(nextId);
      if (nextId !== ent.entity_id) {
        entityRenames.push({ origEntityId: ent.entity_id, newEntityId: nextId });
      }
    }

    plan.push({
      deviceId: dev.id,
      oldName,
      newName,
      entityRenames,
    });
    seq += 1;
  }

  return plan;
}

/**
 * PatternMemory learns per-model naming templates, label habits, and Assist preferences
 * as the user organizes devices. Persists optionally to localStorage.
 */
export class PatternMemory {
  constructor(storageKey = "quick_onboard_pattern_memory_v2") {
    this._storageKey = storageKey;
    this._patterns = {};
    this._load();
  }

  _load() {
    try {
      if (typeof localStorage !== "undefined") {
        const raw = localStorage.getItem(this._storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") this._patterns = parsed;
        }
      }
    } catch (_err) {}
  }

  _save() {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(this._storageKey, JSON.stringify(this._patterns));
      }
    } catch (_err) {}
  }

  _modelKey(device) {
    const model = String(device?.model || "").trim().toLowerCase();
    if (!model) return "";
    const mfr = String(device?.manufacturer || "").trim().toLowerCase();
    return `${mfr}::${model}`;
  }

  /**
   * Learn from a freshly saved device configuration.
   */
  record({ device, areaName, deviceName, deviceLabels, primaryEntityLabels, primaryAssistExpose }) {
    const key = this._modelKey(device);
    if (!key) return;
    const trimmed = String(deviceName || "").trim();
    if (!trimmed || isGenericDeviceName(trimmed)) return;

    // Extract stem by stripping leading areaName and trailing number
    let stem = trimmed;
    let hadAreaPrefix = false;
    const cleanArea = String(areaName || "").trim();
    if (cleanArea && stem.startsWith(cleanArea)) {
      stem = stem.slice(cleanArea.length).trim();
      hadAreaPrefix = true;
    }
    const numMatch = stem.match(/^(.*?)(\s*)(\d+)$/);
    const numbered = Boolean(numMatch);
    const useSpace = numMatch ? numMatch[2].length > 0 : null;
    if (numMatch && numMatch[1].trim()) {
      stem = numMatch[1].trim();
    }

    this._patterns[key] = {
      stem: stem || "",
      hadAreaPrefix,
      numbered,
      useSpace,
      deviceLabels: Array.from(deviceLabels || []),
      primaryEntityLabels: Array.from(primaryEntityLabels || []),
      primaryAssistExpose: typeof primaryAssistExpose === "boolean" ? primaryAssistExpose : null,
      updatedAt: Date.now(),
    };
    this._save();
  }

  get(device) {
    const key = this._modelKey(device);
    return key ? this._patterns[key] || null : null;
  }

  clear() {
    this._patterns = {};
    this._save();
  }
}

/**
 * Match existing HA labels semantically for a given device role.
 */
export function matchSemanticLabels(role, labels) {
  const matched = [];
  if (!Array.isArray(labels) || labels.length === 0) return matched;

  const rules = {
    main_light: [/(主照明|照明|主灯|main[_\s-]?light|lighting)/i, AUTO_OFF_LABEL_RE],
    ambient_light: [/(氛围|调光|灯带|ambient|accent|strip)/i, AUTO_OFF_LABEL_RE],
    cover: [/(窗帘|遮阳|curtain|shade|cover)/i],
    climate: [/(温控|环境|空调|暖通|climate|hvac)/i],
    wireless: [/(无线|遥控|按键|wireless|remote|button)/i],
    sensor: [/(传感|监测|安防|sensor|security)/i],
    plug: [/(插座|用电|plug|outlet)/i],
    wall_switch: [], // Wall switches may be always-on relays; avoid guessing auto-off
  };

  const patterns = rules[role] || [];
  for (const pat of patterns) {
    for (const lbl of labels) {
      const hay = `${lbl.label_id} ${lbl.name}`;
      if (pat.test(hay) && !ALWAYS_ON_LABEL_RE.test(hay) && !matched.includes(lbl.label_id)) {
        matched.push(lbl.label_id);
      }
    }
  }
  return matched;
}

/**
 * Generate 1-2 natural spoken aliases for a device name + area name.
 */
export function suggestVoiceAliases(deviceName, areaName) {
  const name = String(deviceName || "").trim();
  const area = String(areaName || "").trim();
  if (!name || isGenericDeviceName(name)) return [];
  const aliases = [];
  // e.g. "书房吊柜灯带" -> "书房灯带"
  if (area && name.startsWith(area) && name.length > area.length + 3) {
    const rest = name.slice(area.length).trim();
    const tailWords = ["灯带", "射灯", "筒灯", "吊灯", "吸顶灯", "台灯", "夜灯", "窗帘", "浴霸", "空调", "风扇"];
    for (const tail of tailWords) {
      if (rest.endsWith(tail) && rest !== tail) {
        const shortAlias = `${area}${tail}`;
        if (shortAlias !== name && !aliases.includes(shortAlias)) aliases.push(shortAlias);
        break;
      }
    }
  }
  return aliases;
}

/**
 * Determine recommended default Assist exposure for a single entity.
 */
export function recommendAssistExpose(
  entity,
  entityLabels = [],
  states = null,
  device = null,
  deviceEntities = null
) {
  if (!entity || entity.disabled_by || entity.hidden_by || isIdentifyEntity(entity, states)) return false;
  if (entity.entity_category === "diagnostic" || entity.entity_category === "config") return false;
  if (device && isRelayLikeEntity(entity, device, deviceEntities || [entity], states)) return false;
  const domain = getDomain(entity.entity_id);
  const raw = `${entity.entity_id} ${entity.original_name || ""} ${entity.name || ""}`;
  if (/(battery|signal|rssi|lqi|linkquality|voltage|update|diagnostic|identify|电量|信号)/i.test(raw)) {
    return false;
  }
  if (entityLabels.some((lid) => ALWAYS_ON_LABEL_RE.test(lid))) return false;
  return [
    "light",
    "cover",
    "climate",
    "water_heater",
    "humidifier",
    "fan",
    "vacuum",
    "media_player",
  ].includes(domain);
}

/**
 * Build a full zero-token local smart suggestion for an unorganized device.
 */
export function buildLocalSuggestion({
  device,
  entities,
  areas,
  labels,
  allDevices,
  states,
  walkAreaId,
  patternMemory,
  lang = "zh",
}) {
  const reasons = [];
  const targetAreaId = device.area_id || walkAreaId || "";
  const areaObj = (areas || []).find((a) => a.area_id === targetAreaId) || null;
  const areaName = areaObj?.name || "";

  if (!device.area_id && walkAreaId && areaName) {
    reasons.push(lang === "en" ? `Room Walk: ${areaName}` : `巡房锁定：${areaName}`);
  }

  const inferred = inferDeviceType(device, entities, states, lang);
  const learned = patternMemory ? patternMemory.get(device) : null;

  // Existing names in the same room (excluding this device)
  const siblingNames = (allDevices || [])
    .filter((d) => d.id !== device.id && (!targetAreaId || d.area_id === targetAreaId))
    .map((d) => d.name_by_user || d.name || "")
    .filter((n) => n && !isGenericDeviceName(n));

  const currentName = (device.name_by_user || device.name || "").trim();
  let suggestedName = currentName;

  if (isGenericDeviceName(currentName)) {
    if (learned && learned.stem) {
      const prefix =
        learned.hadAreaPrefix && areaName
          ? lang === "en"
            ? `${areaName} ${learned.stem}`
            : `${areaName}${learned.stem}`
          : learned.stem;
      suggestedName = computeNextSequentialName({
        basePrefix: prefix,
        existingNames: siblingNames,
        preferNumbered: learned.numbered,
        separator: typeof learned.useSpace === "boolean" ? (learned.useSpace ? " " : "") : null,
      });
      reasons.push(lang === "en" ? "Learned from same model" : "复用同型号命名习惯");
    } else if (areaName) {
      const prefix = lang === "en" ? `${areaName} ${inferred.noun}` : `${areaName}${inferred.noun}`;
      // Check if multiple unorganized devices of the same model exist; if so, prefer numbered
      const sameModelCount = (allDevices || []).filter(
        (d) => d.model && device.model && d.model === device.model
      ).length;
      suggestedName = computeNextSequentialName({
        basePrefix: prefix,
        existingNames: siblingNames,
        preferNumbered: sameModelCount > 1 && ["main_light", "ambient_light"].includes(inferred.role),
      });
      reasons.push(lang === "en" ? `Detected: ${inferred.noun}` : `品类推断：${inferred.noun}`);
    } else {
      suggestedName = inferred.noun;
      reasons.push(lang === "en" ? `Detected: ${inferred.noun}` : `品类推断：${inferred.noun}`);
    }
  }

  // Labels suggestion (only valid existing HA label IDs)
  const validLabelIds = new Set((labels || []).map((l) => l.label_id));
  const suggestedDeviceLabels = new Set(device.labels || []);
  const suggestedPrimaryEntityLabels = new Set();

  if (learned) {
    for (const lid of learned.deviceLabels || []) {
      if (validLabelIds.has(lid)) suggestedDeviceLabels.add(lid);
    }
    for (const lid of learned.primaryEntityLabels || []) {
      if (validLabelIds.has(lid)) suggestedPrimaryEntityLabels.add(lid);
    }
    if ((learned.deviceLabels?.length || 0) + (learned.primaryEntityLabels?.length || 0) > 0) {
      reasons.push(lang === "en" ? "Matched model labels" : "沿用同型号标签");
    }
  } else {
    const semanticLabels = matchSemanticLabels(inferred.role, labels);
    for (const lid of semanticLabels) {
      suggestedPrimaryEntityLabels.add(lid);
    }
    if (semanticLabels.length > 0) {
      reasons.push(lang === "en" ? "Auto-matched labels" : "语义匹配标签");
    }
  }

  // Assist recommendations per entity
  const assistMap = {};
  const activeEntities = (entities || []).filter((e) => !e.disabled_by);
  const primaries = activeEntities.filter((e) => isPrimaryControllable(e, states));
  for (const ent of activeEntities) {
    const combinedLabels = [
      ...(ent.labels || []),
      ...(primaries.length === 1 && primaries[0].entity_id === ent.entity_id
        ? Array.from(suggestedPrimaryEntityLabels)
        : []),
    ];
    if (
      learned &&
      typeof learned.primaryAssistExpose === "boolean" &&
      primaries.length === 1 &&
      primaries[0].entity_id === ent.entity_id
    ) {
      assistMap[ent.entity_id] = learned.primaryAssistExpose;
    } else {
      assistMap[ent.entity_id] = recommendAssistExpose(
        ent,
        combinedLabels,
        states,
        device,
        activeEntities
      );
    }
  }

  const aliases = suggestVoiceAliases(suggestedName, areaName);

  const hasAnySuggestion =
    targetAreaId !== (device.area_id || "") ||
    suggestedName !== currentName ||
    suggestedDeviceLabels.size > (device.labels?.length || 0) ||
    suggestedPrimaryEntityLabels.size > 0 ||
    aliases.length > 0;

  return {
    applied: hasAnySuggestion,
    areaId: targetAreaId,
    deviceName: suggestedName,
    deviceLabels: Array.from(suggestedDeviceLabels),
    primaryEntityLabels: Array.from(suggestedPrimaryEntityLabels),
    aliases,
    assistMap,
    inferredRole: inferred.role,
    reasons,
  };
}
