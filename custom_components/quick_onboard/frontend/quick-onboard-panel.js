/**
 * Quick Onboard — Zero-dependency native Home Assistant Custom Panel
 * Rapid zero-token hardware onboarding, identification, naming, tagging,
 * Assist exposure control, Always-On Relay Guard, and YAML inventory export.
 *
 * MIT License — 100% generic, reads live HA registries via WebSocket API.
 */

const PANEL_VERSION = "0.1.0";

const VIRTUAL_INTEGRATIONS = new Set([
  "hassio",
  "supervisor",
  "mobile_app",
  "sun",
  "met",
  "backup",
  "quick_onboard",
  "homeassistant",
  "radio_browser",
  "shopping_list",
  "local_todo",
  "default_config",
  "analytics",
  "hacs",
  "cloud",
  "person",
  "zone",
  "ibeacon",
  "bluetooth",
  "dhcp",
  "ssdp",
  "zeroconf",
]);

const GENERIC_NAME_PATTERNS = [
  /^lightbulb(\s*\d*)?$/i,
  /^dimmer(\s*\d*)?$/i,
  /^wall\s*switch(\s*\d*)?$/i,
  /^smart\s*(switch|plug|outlet|bulb|lamp|curtain|light)(\s*\d*)?$/i,
  /^curtain(\s*\d*)?$/i,
  /^blind(\s*\d*)?$/i,
  /^heater(\s*\d*)?$/i,
  /^button(\s*\d*)?$/i,
  /^cube(\s*\d*)?$/i,
  /^switch(\s*\d*)?$/i,
  /^sensor(\s*\d*)?$/i,
  /^outlet(\s*\d*)?$/i,
  /^plug(\s*\d*)?$/i,
  /^fan(\s*\d*)?$/i,
  /^lamp(\s*\d*)?$/i,
  /^socket(\s*\d*)?$/i,
  /^relay(\s*\d*)?$/i,
  /^thermostat(\s*\d*)?$/i,
  /^wireless\s*(mini\s*)?(switch|button)(\s*\d*)?$/i,
  /^aqara[\s_-]/i,
  /^lumi[\s._-]/i,
  /^mi[\s_-](light|switch|plug|sensor)/i,
  /^tuya[\s_-]/i,
  /^zigbee[\s_-]/i,
  /^matter[\s_-]/i,
  /^0x[0-9a-f]{6,}$/i,
  /^[a-z]{1,4}\d{2,5}(-[0-9a-f]{4,})?$/i,
];

const ALWAYS_ON_LABEL_RE =
  /(常供电|勿关|常通电|保护|防误关|always[_\s-]?on|keep[_\s-]?on|relay[_\s-]?guard|do[_\s-]?not[_\s-]?turn[_\s-]?off|chang_gong_dian)/i;

const AUTO_OFF_LABEL_RE =
  /(离家|睡眠|全关|必关|away[_\s-]?off|sleep[_\s-]?off|auto[_\s-]?off|turn[_\s-]?off|chi_jia_bi_guan|shui_mian_bi_guan)/i;

const HA_COLOR_MAP = {
  red: "#e53935",
  pink: "#d81b60",
  purple: "#8e24aa",
  "deep-purple": "#5e35b1",
  indigo: "#3949ab",
  blue: "#1e88e5",
  "light-blue": "#039be5",
  cyan: "#00acc1",
  teal: "#00897b",
  green: "#43a047",
  "light-green": "#7cb342",
  lime: "#c0ca33",
  yellow: "#fdd835",
  amber: "#ffb300",
  orange: "#fb8c00",
  "deep-orange": "#f4511e",
  brown: "#6d4c41",
  grey: "#757575",
  "blue-grey": "#546e7a",
  primary: "var(--primary-color, #03a9f4)",
  accent: "var(--accent-color, #ff9800)",
};

const LABEL_COLOR_CHOICES = [
  "red",
  "orange",
  "amber",
  "green",
  "teal",
  "cyan",
  "blue",
  "indigo",
  "purple",
  "pink",
  "brown",
  "blue-grey",
];

// General-purpose bilingual smart-home term dictionary for clean ASCII entity_id suggestions.
// Ordered longest-first at lookup time.
const SEMANTIC_DICT = [
  ["阳台卧室", "balcony_bedroom"],
  ["主卫生间", "master_bathroom"],
  ["客卫生间", "guest_bathroom"],
  ["无线开关", "wireless_switch"],
  ["智能门锁", "smart_lock"],
  ["扫地机器人", "vacuum"],
  ["洗碗机", "dishwasher"],
  ["洗衣机", "washer"],
  ["烘干机", "dryer"],
  ["热水器", "water_heater"],
  ["吸顶灯", "ceiling_light"],
  ["镜前灯", "mirror_light"],
  ["背景墙", "feature_wall"],
  ["电视墙", "tv_wall"],
  ["衣帽间", "closet"],
  ["卫生间", "bathroom"],
  ["储藏室", "storage"],
  ["儿童房", "kids_room"],
  ["洗衣房", "laundry"],
  ["影音室", "media_room"],
  ["地下室", "basement"],
  ["办公室", "office"],
  ["温湿度", "climate_sensor"],
  ["扫地机", "vacuum"],
  ["落地灯", "floor_lamp"],
  ["吊柜", "cabinet"],
  ["客卫", "bathroom"],
  ["主卫", "master_bathroom"],
  ["主卧", "master_bedroom"],
  ["次卧", "second_bedroom"],
  ["客卧", "guest_room"],
  ["卧室", "bedroom"],
  ["客厅", "living_room"],
  ["餐厅", "dining_room"],
  ["厨房", "kitchen"],
  ["书房", "study"],
  ["阳台", "balcony"],
  ["门厅", "entryway"],
  ["玄关", "entryway"],
  ["入户", "entryway"],
  ["过厅", "foyer"],
  ["过道", "hallway"],
  ["走廊", "hallway"],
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
  ["魔方", "cube"],
  ["开关", "switch"],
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
  ["网关", "hub"],
  ["门锁", "lock"],
  ["冰箱", "fridge"],
  ["电视", "tv"],
  ["音箱", "speaker"],
  ["沙发", "sofa"],
  ["床头", "bedside"],
  ["餐桌", "dining_table"],
  ["书桌", "desk"],
  ["吧台", "bar"],
  ["橱柜", "cabinet"],
  ["衣柜", "wardrobe"],
  ["鞋柜", "shoe_cabinet"],
  ["电池", "battery"],
  ["电量", "battery"],
  ["功率", "power"],
  ["能耗", "energy"],
  ["通道", "ch"],
  ["左键", "left"],
  ["中键", "center"],
  ["右键", "right"],
  ["识别", "identify"],
  ["侧面", "side"],
  ["风扇", "fan"],
  ["灯", "light"],
  ["左", "left"],
  ["中", "center"],
  ["右", "right"],
  ["上", "top"],
  ["下", "bottom"],
  ["前", "front"],
  ["后", "back"],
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

const DOMAIN_ICONS = {
  light: "💡",
  switch: "🔌",
  cover: "🪟",
  climate: "🌡️",
  fan: "🌀",
  button: "🔔",
  event: "🎛️",
  sensor: "📊",
  binary_sensor: "📡",
  lock: "🔐",
  vacuum: "🤖",
  media_player: "🔊",
  camera: "📷",
  alarm_control_panel: "🛡️",
  number: "🔢",
  select: "📋",
  update: "⬆️",
};

const I18N = {
  zh: {
    appTitle: "设备快录",
    subtitle: "零 Token 极速认亲 · 命名 · 分房 · 打标 · 导出",
    liveListen: "实时监听",
    liveListening: "监听中",
    liveHint: "实时监听已开启 — 按一下任意无线开关 / 翻动魔方 / 触发门磁或人体传感器，将立即置顶认亲",
    liveCaught: "刚触发设备",
    editNow: "立即编辑",
    clearLive: "清空",
    newArea: "+ 房间",
    newLabel: "+ 标签",
    exportYaml: "导出 YAML",
    refresh: "刷新",
    progressText: (done, total, todo) => `已整理 ${done} / ${total} 台（待整理 ${todo} 台）`,
    activeFlashBanner: (n) => `正在试探 ${n} 个实体，将在数秒后自动复原`,
    restoreAll: "立即复原全部",
    tabNeeds: "待整理",
    tabDone: "已整理",
    tabAll: "全部",
    searchPlaceholder: "搜索设备名 / 型号 / 房间 / 实体 ID...",
    allIntegrations: "全部集成 / 网关",
    allModels: "全部型号",
    groupByModel: "按型号分组",
    hideVirtual: "隐藏系统/虚拟设备",
    unassignedArea: "未分房",
    needsSetupBadge: "待整理",
    organizedBadge: "已整理",
    edit: "编辑",
    flashLight: (s) => `⚡ 亮 ${s}s`,
    flashing: "复原",
    jogCover: "🪟 微动",
    identify: "🔔 识别",
    testSwitch: "⚠️ 试切 2s",
    noDevices: "当前筛选条件下没有设备",
    loading: "正在读取 Home Assistant 注册表...",
    loadError: "读取注册表失败",
    editorRoom: "1. 归属房间（Area）",
    editorDevice: "2. 设备名称与设备标签",
    deviceNameLabel: "设备显示名（name_by_user）",
    deviceNamePlaceholder: "例如：书房吊柜灯带 / 客厅电视墙射灯1",
    prependAreaBtn: "填入房间前缀",
    deviceLabelsLabel: "设备级标签",
    editorEntities: "3. 实体配置（命名 / entity_id / Assist / 保护）",
    strategyLabel: "entity_id 策略",
    strategySmart: "英文语义词典",
    strategyKeep: "保留原 ID",
    strategyManual: "手动编辑",
    lockedBanner: "已整理设备：为防自动化/仪表盘断链，原 entity_id 已锁定",
    unlockBtn: "🔓 解锁修改",
    autoHideIdentify: "🙈 保存时自动隐藏 Identify 识别按钮",
    singlePrimaryHint: "单功能主实体：名称留空自动继承设备名（避免重复）",
    entityNameLabel: "实体名称",
    entityNamePlaceholderSingle: "留空 = 继承设备名",
    entityNamePlaceholderMulti: "简洁角色名，如：照明 / 暖风 / 左键",
    entityIdLabel: "entity_id",
    aliasesLabel: "口语别名（逗号分隔）",
    aliasesPlaceholder: "如：书房灯带, 书房吊柜底板灯带",
    assistExpose: "🎙️ Assist 语音/AI",
    hiddenToggle: "🙈 隐藏实体",
    alwaysOnGuard: "🛡️ 常供电保护",
    alwaysOnApplied: "已一键应用：隐藏 + 关闭 Assist + 匹配保护标签",
    alwaysOnNoLabel: "已隐藏并关闭 Assist（提示：尚未建「常供电」类标签，可点击 + 标签 新建）",
    showDisabled: (n) => `展开已停用实体 (${n})`,
    hideDisabled: "收起已停用实体",
    cancel: "取消",
    save: "保存",
    saveNext: "保存并下一台",
    saveFlashNext: "⚡ 保存并闪下一盏",
    saving: "保存中...",
    savedToast: "已保存到 Home Assistant",
    saveErrorToast: "保存失败",
    noNextDevice: "当前筛选列表已无下一台待整理设备 🎉",
    noNextLight: "当前筛选列表已无下一盏待整理灯具 🎉",
    confirmSwitchTitle: "⚠️ 开关断电安全确认",
    confirmSwitchBody: (name, eid) =>
      `即将临时翻转开关「${name}」（${eid}）并在 2 秒后自动复原。\n\n请确认该回路未接入路由器、NAS、网关、鱼缸或常供电智能灯，避免误断电！`,
    confirmSwitchOk: "确认安全，试切 2 秒",
    confirmUnlockTitle: "🔓 解锁修改 entity_id？",
    confirmUnlockBody:
      "该设备此前已整理。Home Assistant 修改 entity_id 不会自动更新现有的自动化、脚本或仪表盘引用。\n\n确认要解锁编辑其 entity_id 吗？",
    confirmUnlockOk: "确认解锁",
    createAreaTitle: "新建房间（Area）",
    areaNameLabel: "房间名称 *",
    areaNamePlaceholder: "例如：书房 / Living Room",
    areaIconLabel: "MDI 图标（可选）",
    areaAliasesLabel: "房间别名（逗号分隔，可选）",
    areaLabelsLabel: "所属区域标签（可选）",
    createBtn: "立即创建",
    areaCreated: "房间已创建",
    createLabelTitle: "新建标签（Label）",
    labelNameLabel: "标签名称 *",
    labelNamePlaceholder: "例如：常供电勿关 / 离家必关",
    labelColorLabel: "颜色",
    labelIconLabel: "MDI 图标（可选）",
    labelDescLabel: "说明（可选）",
    labelCreated: "标签已创建",
    exportTitle: "导出标准 devices.yaml 资产台账",
    exportScopeAll: "包含当前可见设备",
    exportScopeDone: "仅导出已整理设备",
    copyYaml: "📋 复制 YAML",
    downloadYaml: "⬇ 下载 devices.yaml",
    copiedToast: "已复制到剪贴板",
    copyFailedToast: "复制失败，请手动全选复制",
    identifySent: "已触发设备 Identify 识别信号",
    coverJogged: "窗帘已微动，将在 4 秒后复原",
    coverOpenStop: "位置未知：已短点开合 2.5 秒并停止",
    lightFlashing: (s) => `已点亮/闪烁，${s} 秒后自动复原`,
    lightRestored: "已复原设备状态",
    switchTested: "已安全试切，2 秒后复原",
    exposeUnavailable: "当前 HA 版本不支持 Assist 暴露接口，已自动跳过",
    unknownModel: "未标注型号",
    unknownIntegration: "其他集成",
    requiredField: "请填写必填项",
  },
  en: {
    appTitle: "Quick Onboard",
    subtitle: "Zero-token rapid device identification, naming, tagging & YAML export",
    liveListen: "Live Catch",
    liveListening: "Listening",
    liveHint: "Live Catch active — press any wireless button, flip a cube, or trigger a sensor to pin it here immediately",
    liveCaught: "Just Triggered",
    editNow: "Edit Now",
    clearLive: "Clear",
    newArea: "+ Area",
    newLabel: "+ Label",
    exportYaml: "Export YAML",
    refresh: "Refresh",
    progressText: (done, total, todo) => `Organized ${done} / ${total} (${todo} remaining)`,
    activeFlashBanner: (n) => `Testing ${n} entity(ies) — will auto-restore shortly`,
    restoreAll: "Restore All Now",
    tabNeeds: "Needs Setup",
    tabDone: "Organized",
    tabAll: "All",
    searchPlaceholder: "Search device, model, area, entity_id...",
    allIntegrations: "All Integrations / Hubs",
    allModels: "All Models",
    groupByModel: "Group by Model",
    hideVirtual: "Hide system/virtual",
    unassignedArea: "No Area",
    needsSetupBadge: "Needs Setup",
    organizedBadge: "Organized",
    edit: "Edit",
    flashLight: (s) => `⚡ Flash ${s}s`,
    flashing: "Restore",
    jogCover: "🪟 Jog",
    identify: "🔔 Identify",
    testSwitch: "⚠️ Test 2s",
    noDevices: "No devices match the current filters",
    loading: "Loading Home Assistant registries...",
    loadError: "Failed to load registries",
    editorRoom: "1. Area",
    editorDevice: "2. Device Name & Labels",
    deviceNameLabel: "Device Name (name_by_user)",
    deviceNamePlaceholder: "e.g., Study Cabinet Strip / Living Room Spot 1",
    prependAreaBtn: "Prefix Area",
    deviceLabelsLabel: "Device Labels",
    editorEntities: "3. Entities (Naming / entity_id / Assist / Guard)",
    strategyLabel: "entity_id Mode",
    strategySmart: "Smart Slug",
    strategyKeep: "Keep Original",
    strategyManual: "Manual",
    lockedBanner: "Organized device: entity_id locked to prevent breaking automations/dashboards",
    unlockBtn: "🔓 Unlock",
    autoHideIdentify: "🙈 Auto-hide Identify button(s) on save",
    singlePrimaryHint: "Single primary entity: leave name blank to inherit device name cleanly",
    entityNameLabel: "Entity Name",
    entityNamePlaceholderSingle: "Blank = inherit device name",
    entityNamePlaceholderMulti: "Short role, e.g., Light / Heater / Left",
    entityIdLabel: "entity_id",
    aliasesLabel: "Voice Aliases (comma-separated)",
    aliasesPlaceholder: "e.g., Study Strip, Desk Light",
    assistExpose: "🎙️ Assist Expose",
    hiddenToggle: "🙈 Hidden",
    alwaysOnGuard: "🛡️ Always-On Guard",
    alwaysOnApplied: "Applied: Hidden + Assist OFF + protection label matched",
    alwaysOnNoLabel: "Hidden & Assist OFF (tip: create an 'Always-On' label with + Label)",
    showDisabled: (n) => `Show disabled entities (${n})`,
    hideDisabled: "Hide disabled entities",
    cancel: "Cancel",
    save: "Save",
    saveNext: "Save & Next",
    saveFlashNext: "⚡ Save & Flash Next",
    saving: "Saving...",
    savedToast: "Saved to Home Assistant",
    saveErrorToast: "Save failed",
    noNextDevice: "No more unorganized devices in current filter 🎉",
    noNextLight: "No more unorganized lights in current filter 🎉",
    confirmSwitchTitle: "⚠️ Power Cut Safety Check",
    confirmSwitchBody: (name, eid) =>
      `About to toggle switch "${name}" (${eid}) and restore it after 2 seconds.\n\nMake sure this circuit is NOT powering a router, NAS, hub, or smart light!`,
    confirmSwitchOk: "Confirmed Safe, Test 2s",
    confirmUnlockTitle: "🔓 Unlock entity_id?",
    confirmUnlockBody:
      "This device is already organized. Changing an entity_id in Home Assistant will NOT automatically update existing automations, scripts, or dashboards.\n\nUnlock entity_id editing anyway?",
    confirmUnlockOk: "Unlock Anyway",
    createAreaTitle: "Create New Area",
    areaNameLabel: "Area Name *",
    areaNamePlaceholder: "e.g., Study / Living Room",
    areaIconLabel: "MDI Icon (optional)",
    areaAliasesLabel: "Aliases (comma-separated, optional)",
    areaLabelsLabel: "Area Labels (optional)",
    createBtn: "Create",
    areaCreated: "Area created",
    createLabelTitle: "Create New Label",
    labelNameLabel: "Label Name *",
    labelNamePlaceholder: "e.g., Always-On Guard / Away Off",
    labelColorLabel: "Color",
    labelIconLabel: "MDI Icon (optional)",
    labelDescLabel: "Description (optional)",
    labelCreated: "Label created",
    exportTitle: "Export devices.yaml Inventory",
    exportScopeAll: "Current visible devices",
    exportScopeDone: "Organized devices only",
    copyYaml: "📋 Copy YAML",
    downloadYaml: "⬇ Download devices.yaml",
    copiedToast: "Copied to clipboard",
    copyFailedToast: "Copy failed, please select and copy manually",
    identifySent: "Identify signal sent",
    coverJogged: "Cover jogged — restoring in 4s",
    coverOpenStop: "Position unknown: nudged 2.5s and stopped",
    lightFlashing: (s) => `Flashing light — auto-restoring in ${s}s`,
    lightRestored: "Restored original state",
    switchTested: "Switch toggled — restoring in 2s",
    exposeUnavailable: "Assist expose API unavailable on this HA instance",
    unknownModel: "Unknown Model",
    unknownIntegration: "Other",
    requiredField: "Please fill in required fields",
  },
};

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getDomain(entityId) {
  const idx = String(entityId || "").indexOf(".");
  return idx > 0 ? entityId.slice(0, idx) : "";
}

function getObjectId(entityId) {
  const idx = String(entityId || "").indexOf(".");
  return idx > 0 ? entityId.slice(idx + 1) : String(entityId || "");
}

function resolveColor(color) {
  if (!color) return "#607d8b";
  if (color.startsWith("#") || color.startsWith("rgb") || color.startsWith("var(")) {
    return color;
  }
  return HA_COLOR_MAP[color] || "#607d8b";
}

function isIdentifyEntity(entity) {
  if (!entity) return false;
  const domain = getDomain(entity.entity_id);
  if (domain !== "button") return false;
  const raw = `${entity.entity_id} ${entity.original_name || ""} ${entity.name || ""}`;
  return /identify/i.test(raw);
}

function isPrimaryControllable(entity) {
  if (!entity || entity.disabled_by || isIdentifyEntity(entity)) return false;
  const domain = getDomain(entity.entity_id);
  return [
    "light",
    "switch",
    "cover",
    "climate",
    "fan",
    "lock",
    "vacuum",
    "media_player",
    "event",
    "binary_sensor",
    "sensor",
  ].includes(domain);
}

function isGenericDeviceName(name) {
  const trimmed = String(name || "").trim();
  if (!trimmed) return true;
  return GENERIC_NAME_PATTERNS.some((re) => re.test(trimmed));
}

function transliterateToSlug(text) {
  let s = String(text || "").trim();
  if (!s) return "";
  for (const [cn, en] of SEMANTIC_DICT) {
    if (s.includes(cn)) {
      s = s.split(cn).join(` ${en} `);
    }
  }
  s = s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");
  // Deduplicate immediate repeated tokens like "study_study_light" -> "study_light"
  const parts = s.split("_").filter(Boolean);
  const deduped = [];
  for (const p of parts) {
    if (deduped.length === 0 || deduped[deduped.length - 1] !== p) {
      deduped.push(p);
    }
  }
  return deduped.join("_");
}

function buildSmartEntityId({
  entity,
  areaName,
  deviceName,
  suffixName,
  isSinglePrimary,
  takenIds,
}) {
  const domain = getDomain(entity.entity_id);
  const origObj = getObjectId(entity.entity_id);

  // Keep identify buttons simple unless renamed
  const areaSlug = transliterateToSlug(areaName);
  const devSlug = transliterateToSlug(deviceName);
  const sufSlug = transliterateToSlug(suffixName);

  const tokens = [];
  const pushTokens = (slug) => {
    if (!slug) return;
    for (const part of slug.split("_").filter(Boolean)) {
      if (tokens[tokens.length - 1] !== part) {
        tokens.push(part);
      }
    }
  };

  if (areaSlug && (!devSlug || !devSlug.startsWith(areaSlug))) {
    pushTokens(areaSlug);
  }
  pushTokens(devSlug);

  if (!isSinglePrimary) {
    if (sufSlug) {
      pushTokens(sufSlug);
    } else {
      // Derive suffix from original entity name or object_id tail
      const origHint = transliterateToSlug(entity.original_name || "");
      const cleanOrigHint = origHint.replace(/^(lightbulb|dimmer|wall_switch)$/, "");
      if (cleanOrigHint) {
        pushTokens(cleanOrigHint);
      } else {
        const tailMatch = origObj.match(
          /(side_\d+|button_\d+|switch_\d+|ch_?\d+|battery|temperature|humidity|illuminance|identify|light|heater|power|energy|\d+)$/i
        );
        if (tailMatch) {
          pushTokens(tailMatch[1].toLowerCase());
        } else if (domain === "button" && isIdentifyEntity(entity)) {
          pushTokens("identify");
        }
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
    while (takenIds.has(`${domain}.${base}_${idx}`) && `${domain}.${base}_${idx}` !== entity.entity_id) {
      idx += 1;
    }
    candidate = `${domain}.${base}_${idx}`;
  }
  return candidate;
}

function yamlScalar(val) {
  if (val === null || val === undefined) return "null";
  if (typeof val === "boolean" || typeof val === "number") return String(val);
  const s = String(val);
  if (
    s === "" ||
    /^(true|false|yes|no|on|off|null|~)$/i.test(s) ||
    /^[-?:,[\]{}#&*!|>'"%@`\s]/.test(s) ||
    /[:#\n\r\t]/.test(s) ||
    /\s$/.test(s) ||
    /^\d+(\.\d+)?$/.test(s)
  ) {
    return JSON.stringify(s);
  }
  return s;
}

function yamlInlineList(items) {
  return `[${items.map((x) => yamlScalar(x)).join(", ")}]`;
}

const STYLES = `
:host {
  display: block;
  min-height: 100vh;
  background: var(--primary-background-color, #fafafa);
  color: var(--primary-text-color, #212121);
  font-family: var(--paper-font-body1_-_font-family, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif);
  box-sizing: border-box;
  --qo-card: var(--card-background-color, #ffffff);
  --qo-border: var(--divider-color, rgba(0, 0, 0, 0.12));
  --qo-primary: var(--primary-color, #03a9f4);
  --qo-secondary: var(--secondary-text-color, #6b7280);
  --qo-success: var(--success-color, #2e7d32);
  --qo-warning: var(--warning-color, #ef6c00);
  --qo-error: var(--error-color, #d32f2f);
  --qo-radius: 12px;
}

*, *::before, *::after { box-sizing: border-box; }

.qo-shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.qo-header {
  position: sticky;
  top: 0;
  z-index: 20;
  background: var(--app-header-background-color, var(--qo-card));
  color: var(--app-header-text-color, var(--primary-text-color, #212121));
  border-bottom: 1px solid var(--qo-border);
  padding: 10px 14px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.qo-header-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.qo-menu-btn {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  border: 1px solid var(--qo-border);
  background: transparent;
  color: inherit;
  font-size: 20px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.qo-title-wrap {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.qo-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.qo-title {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  line-height: 1.2;
}

.qo-ver {
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 999px;
  background: rgba(3, 169, 244, 0.14);
  color: var(--qo-primary);
  font-weight: 600;
}

.qo-subtitle {
  font-size: 12px;
  color: var(--qo-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.qo-header-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.qo-btn {
  min-height: 38px;
  padding: 6px 12px;
  border-radius: 10px;
  border: 1px solid var(--qo-border);
  background: var(--qo-card);
  color: var(--primary-text-color, #212121);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  transition: transform 0.08s ease, background 0.15s ease, border-color 0.15s ease;
  white-space: nowrap;
}

.qo-btn:active { transform: scale(0.97); }
.qo-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.qo-btn:hover:not(:disabled) { border-color: var(--qo-primary); }

.qo-btn-primary {
  background: var(--qo-primary);
  border-color: var(--qo-primary);
  color: #ffffff;
}

.qo-btn-success {
  background: var(--qo-success);
  border-color: var(--qo-success);
  color: #ffffff;
}

.qo-btn-warn {
  background: rgba(255, 152, 0, 0.15);
  border-color: var(--qo-warning);
  color: var(--qo-warning);
}

.qo-btn-danger {
  background: var(--qo-error);
  border-color: var(--qo-error);
  color: #ffffff;
}

.qo-btn-live-on {
  background: rgba(46, 125, 50, 0.16);
  border-color: var(--qo-success);
  color: var(--qo-success);
}

.qo-btn-sm {
  min-height: 34px;
  padding: 4px 10px;
  font-size: 12px;
  border-radius: 8px;
}

.qo-pulse {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--qo-success);
  display: inline-block;
  animation: qoPulse 1.4s infinite;
}

@keyframes qoPulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.35; transform: scale(1.35); }
}

.qo-main {
  width: 100%;
  max-width: 1180px;
  margin: 0 auto;
  padding: 12px 14px 48px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.qo-progress-card {
  background: var(--qo-card);
  border: 1px solid var(--qo-border);
  border-radius: var(--qo-radius);
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.qo-progress-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 13px;
  font-weight: 600;
}

.qo-progress-bar {
  width: 100%;
  height: 8px;
  border-radius: 999px;
  background: var(--qo-border);
  overflow: hidden;
}

.qo-progress-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--qo-primary), var(--qo-success));
  border-radius: 999px;
  transition: width 0.25s ease;
}

.qo-flash-banner {
  background: rgba(255, 152, 0, 0.14);
  border: 1px solid var(--qo-warning);
  border-radius: var(--qo-radius);
  padding: 10px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  font-size: 13px;
  font-weight: 600;
  color: var(--qo-warning);
}

.qo-live-panel {
  background: rgba(46, 125, 50, 0.08);
  border: 1px solid rgba(46, 125, 50, 0.45);
  border-radius: var(--qo-radius);
  padding: 10px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.qo-live-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--qo-success);
  font-weight: 600;
}

.qo-live-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.qo-live-item {
  background: var(--qo-card);
  border: 1px solid var(--qo-success);
  border-radius: 10px;
  padding: 8px 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.qo-live-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 13px;
}

.qo-live-sub {
  font-size: 11px;
  color: var(--qo-secondary);
  font-family: monospace;
}

.qo-filters {
  background: var(--qo-card);
  border: 1px solid var(--qo-border);
  border-radius: var(--qo-radius);
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.qo-tabs {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.qo-tab {
  min-height: 36px;
  padding: 6px 14px;
  border-radius: 999px;
  border: 1px solid var(--qo-border);
  background: transparent;
  color: var(--primary-text-color, #212121);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.qo-tab.active {
  background: var(--qo-primary);
  border-color: var(--qo-primary);
  color: #ffffff;
}

.qo-filter-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.qo-input, .qo-select, .qo-textarea {
  min-height: 40px;
  padding: 8px 11px;
  border-radius: 10px;
  border: 1px solid var(--qo-border);
  background: var(--primary-background-color, #fafafa);
  color: var(--primary-text-color, #212121);
  font-size: 14px;
  font-family: inherit;
}

.qo-input:focus, .qo-select:focus, .qo-textarea:focus {
  outline: 2px solid var(--qo-primary);
  border-color: var(--qo-primary);
}

.qo-input:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.qo-search {
  flex: 1 1 220px;
  min-width: 180px;
}

.qo-select {
  flex: 0 1 220px;
  max-width: 100%;
}

.qo-check-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--qo-border);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  user-select: none;
}

.qo-check-pill input {
  width: 16px;
  height: 16px;
  margin: 0;
  accent-color: var(--qo-primary);
}

.qo-group-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 4px 2px;
  font-size: 13px;
  font-weight: 700;
  color: var(--qo-secondary);
  border-bottom: 1px dashed var(--qo-border);
  margin-top: 4px;
}

.qo-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 10px;
}

.qo-card {
  background: var(--qo-card);
  border: 1px solid var(--qo-border);
  border-radius: var(--qo-radius);
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.qo-card:hover {
  border-color: var(--qo-primary);
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06);
}

.qo-card-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
}

.qo-card-title-wrap {
  min-width: 0;
  flex: 1;
}

.qo-card-name {
  font-size: 15px;
  font-weight: 700;
  line-height: 1.3;
  word-break: break-word;
  display: flex;
  align-items: center;
  gap: 6px;
}

.qo-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  flex-shrink: 0;
}

.qo-dot-todo { background: var(--qo-warning); }
.qo-dot-done { background: var(--qo-success); }

.qo-card-meta {
  margin-top: 3px;
  font-size: 12px;
  color: var(--qo-secondary);
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.qo-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  align-items: center;
}

.qo-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  background: rgba(127, 127, 127, 0.13);
  color: var(--primary-text-color, #212121);
}

.qo-badge-warn {
  background: rgba(255, 152, 0, 0.18);
  color: var(--qo-warning);
}

.qo-badge-area {
  background: rgba(3, 169, 244, 0.14);
  color: var(--qo-primary);
}

.qo-label-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  border: 1px solid transparent;
  cursor: default;
}

.qo-label-chip.selectable {
  min-height: 32px;
  padding: 4px 11px;
  font-size: 12px;
  cursor: pointer;
  background: transparent;
  border-color: var(--qo-border);
  color: var(--primary-text-color, #212121);
}

.qo-label-chip.selectable.selected {
  color: #ffffff;
}

.qo-card-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: auto;
  padding-top: 6px;
  border-top: 1px solid var(--qo-border);
}

.qo-card-actions .qo-btn-edit {
  margin-left: auto;
}

/* Modals & Editor Sheet */
.qo-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  background: rgba(0, 0, 0, 0.56);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
}

.qo-sheet {
  width: 100%;
  max-width: 820px;
  max-height: 92vh;
  background: var(--qo-card);
  border-radius: 16px;
  border: 1px solid var(--qo-border);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.3);
}

.qo-sheet-sm {
  max-width: 480px;
}

.qo-sheet-header {
  padding: 14px 16px;
  border-bottom: 1px solid var(--qo-border);
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}

.qo-sheet-title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
}

.qo-sheet-sub {
  font-size: 12px;
  color: var(--qo-secondary);
  margin-top: 3px;
}

.qo-sheet-body {
  padding: 14px 16px;
  overflow-y: auto;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.qo-sheet-footer {
  padding: 12px 16px;
  border-top: 1px solid var(--qo-border);
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  background: var(--qo-card);
}

.qo-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.qo-section-title {
  font-size: 13px;
  font-weight: 700;
  color: var(--qo-primary);
  text-transform: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.qo-area-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.qo-area-pill {
  min-height: 38px;
  padding: 6px 12px;
  border-radius: 10px;
  border: 1px solid var(--qo-border);
  background: var(--primary-background-color, #fafafa);
  color: var(--primary-text-color, #212121);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.qo-area-pill.selected {
  background: var(--qo-primary);
  border-color: var(--qo-primary);
  color: #ffffff;
}

.qo-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.qo-field-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  align-items: center;
}

.qo-field-row .qo-input {
  flex: 1 1 200px;
}

.qo-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--qo-secondary);
}

.qo-segmented {
  display: inline-flex;
  border: 1px solid var(--qo-border);
  border-radius: 10px;
  overflow: hidden;
}

.qo-seg-btn {
  min-height: 34px;
  padding: 4px 10px;
  border: none;
  border-right: 1px solid var(--qo-border);
  background: transparent;
  color: var(--primary-text-color, #212121);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.qo-seg-btn:last-child { border-right: none; }
.qo-seg-btn.active {
  background: var(--qo-primary);
  color: #ffffff;
}

.qo-lock-banner {
  background: rgba(255, 152, 0, 0.12);
  border: 1px solid var(--qo-warning);
  border-radius: 10px;
  padding: 8px 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 12px;
  color: var(--qo-warning);
  font-weight: 600;
}

.qo-entity-box {
  border: 1px solid var(--qo-border);
  border-radius: 12px;
  padding: 10px 12px;
  background: var(--primary-background-color, #fafafa);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.qo-entity-box.is-hidden-entity {
  opacity: 0.72;
  border-style: dashed;
}

.qo-entity-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.qo-entity-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 8px;
}

.qo-hint {
  font-size: 11px;
  color: var(--qo-secondary);
}

.qo-color-swatches {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.qo-swatch {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: 2px solid transparent;
  cursor: pointer;
}

.qo-swatch.selected {
  border-color: var(--primary-text-color, #212121);
  transform: scale(1.12);
}

.qo-pre {
  background: var(--primary-background-color, #111827);
  border: 1px solid var(--qo-border);
  border-radius: 10px;
  padding: 12px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  line-height: 1.45;
  overflow: auto;
  max-height: 50vh;
  margin: 0;
  white-space: pre;
}

.qo-empty {
  text-align: center;
  padding: 40px 16px;
  color: var(--qo-secondary);
  background: var(--qo-card);
  border: 1px dashed var(--qo-border);
  border-radius: var(--qo-radius);
}

.qo-toast-wrap {
  position: fixed;
  bottom: 18px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 200;
  display: flex;
  flex-direction: column;
  gap: 6px;
  pointer-events: none;
  width: max-content;
  max-width: calc(100vw - 24px);
}

.qo-toast {
  background: #222;
  color: #fff;
  padding: 10px 16px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 600;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25);
}

.qo-toast.error { background: var(--qo-error); }
.qo-toast.success { background: var(--qo-success); }
.qo-toast.warn { background: var(--qo-warning); }

@media (max-width: 640px) {
  .qo-backdrop { padding: 0; align-items: flex-end; }
  .qo-sheet {
    max-width: 100%;
    max-height: 95vh;
    border-radius: 16px 16px 0 0;
  }
  .qo-grid { grid-template-columns: 1fr; }
  .qo-header { padding: 8px 10px; }
  .qo-main { padding: 10px 10px 48px; }
  .qo-sheet-footer { justify-content: stretch; }
  .qo-sheet-footer .qo-btn { flex: 1 1 auto; }
}
`;

export class QuickOnboardPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });

    this._hass = null;
    this._narrow = false;
    this._panel = null;
    this._loadedOnce = false;
    this._loading = false;
    this._loadError = null;
    this._lang = null; // auto-detected from hass.language, user can toggle

    // Live registries
    this._areas = [];
    this._labels = [];
    this._devices = [];
    this._entities = [];
    this._configEntries = new Map();
    this._exposedMap = {}; // entity_id -> { conversation: bool, ... }
    this._exposeApiSupported = true;

    // Filter state
    this._tab = "needs"; // needs | done | all
    this._search = "";
    this._integrationFilter = "";
    this._modelFilter = "";
    this._groupByModel = false;
    this._hideVirtual = true;

    // Live Event Catcher state
    this._liveEnabled = false;
    this._liveUnsub = null;
    this._liveEvents = []; // [{ deviceId, entityId, fromState, toState, ts }]

    // Active hardware test timers: Map<entityId, { timerId, restoreFn }>
    this._activeTests = new Map();

    // Active modals / editor
    this._editor = null; // editor draft object
    this._showDisabledEntities = false;
    this._saving = false;
    this._confirmDialog = null; // { title, body, okLabel, danger, onConfirm }
    this._areaModal = null; // { name, icon, aliases, labels: Set }
    this._labelModal = null; // { name, color, icon, description }
    this._exportModal = null; // { scope: 'visible' | 'done' }
    this._toasts = [];

    this._boundClick = this._onClick.bind(this);
    this._boundInput = this._onInput.bind(this);
    this._boundChange = this._onChange.bind(this);
    this._boundKeyDown = this._onKeyDown.bind(this);
  }

  connectedCallback() {
    this.shadowRoot.addEventListener("click", this._boundClick);
    this.shadowRoot.addEventListener("input", this._boundInput);
    this.shadowRoot.addEventListener("change", this._boundChange);
    window.addEventListener("keydown", this._boundKeyDown);
    this._render();
    if (this._hass && !this._loadedOnce) {
      this._loadAll();
    }
  }

  disconnectedCallback() {
    this.shadowRoot.removeEventListener("click", this._boundClick);
    this.shadowRoot.removeEventListener("input", this._boundInput);
    this.shadowRoot.removeEventListener("change", this._boundChange);
    window.removeEventListener("keydown", this._boundKeyDown);
    this._stopLiveCatch();
    this._restoreAllActiveTests(true);
  }

  set hass(value) {
    const first = !this._hass;
    this._hass = value;
    if (!this._lang && value?.language) {
      this._lang = String(value.language).toLowerCase().startsWith("zh") ? "zh" : "en";
    }
    if (first && this.isConnected && !this._loadedOnce) {
      this._loadAll();
    } else if (this.isConnected) {
      this._patchLiveStates();
    }
  }

  get hass() {
    return this._hass;
  }

  set narrow(value) {
    const next = Boolean(value);
    if (this._narrow !== next) {
      this._narrow = next;
      if (this.isConnected) this._render();
    }
  }

  get narrow() {
    return this._narrow;
  }

  set panel(value) {
    this._panel = value;
    if (this.isConnected) this._render();
  }

  get panel() {
    return this._panel;
  }

  get _t() {
    return I18N[this._lang === "en" ? "en" : "zh"];
  }

  get _flashSeconds() {
    const raw = Number(this._panel?.config?.flash_seconds);
    if (Number.isFinite(raw) && raw >= 1 && raw <= 15) return Math.round(raw);
    return 3;
  }

  _toast(message, kind = "info") {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    this._toasts.push({ id, message, kind });
    this._renderToasts();
    setTimeout(() => {
      this._toasts = this._toasts.filter((t) => t.id !== id);
      this._renderToasts();
    }, 3200);
  }

  _renderToasts() {
    const wrap = this.shadowRoot?.querySelector(".qo-toast-wrap");
    if (!wrap) return;
    wrap.innerHTML = this._toasts
      .map((t) => `<div class="qo-toast ${escapeHtml(t.kind)}">${escapeHtml(t.message)}</div>`)
      .join("");
  }

  async _loadAll() {
    if (!this._hass || this._loading) return;
    this._loading = true;
    this._loadError = null;
    this._loadedOnce = true;
    this._render();

    try {
      const ws = (msg) => this._hass.callWS(msg);
      const [areas, labels, devices, entities, configEntriesRes, exposeRes] =
        await Promise.allSettled([
          ws({ type: "config/area_registry/list" }),
          ws({ type: "config/label_registry/list" }),
          ws({ type: "config/device_registry/list" }),
          ws({ type: "config/entity_registry/list" }),
          ws({ type: "config_entries/get" }),
          ws({ type: "homeassistant/expose_entity/list" }),
        ]);

      if (areas.status === "rejected" || devices.status === "rejected" || entities.status === "rejected") {
        throw new Error(
          areas.reason?.message || devices.reason?.message || entities.reason?.message || "WebSocket error"
        );
      }

      this._areas = Array.isArray(areas.value) ? areas.value : [];
      this._labels = labels.status === "fulfilled" && Array.isArray(labels.value) ? labels.value : [];
      this._devices = Array.isArray(devices.value) ? devices.value : [];
      this._entities = Array.isArray(entities.value) ? entities.value : [];

      this._configEntries = new Map();
      if (configEntriesRes.status === "fulfilled" && Array.isArray(configEntriesRes.value)) {
        for (const ce of configEntriesRes.value) {
          this._configEntries.set(ce.entry_id, ce);
        }
      }

      if (exposeRes.status === "fulfilled" && exposeRes.value?.exposed_entities) {
        this._exposedMap = exposeRes.value.exposed_entities;
        this._exposeApiSupported = true;
      } else {
        this._exposedMap = {};
        this._exposeApiSupported = false;
      }
    } catch (err) {
      this._loadError = err?.message || String(err);
    } finally {
      this._loading = false;
      this._render();
    }
  }

  _getDeviceEntities(deviceId) {
    return this._entities.filter((e) => e.device_id === deviceId);
  }

  _getDeviceConfigEntry(device) {
    const ids = device.config_entries || [];
    for (const id of ids) {
      if (this._configEntries.has(id)) return this._configEntries.get(id);
    }
    return null;
  }

  _getDeviceIntegrationKey(device) {
    const ce = this._getDeviceConfigEntry(device);
    if (ce) return ce.entry_id;
    const ents = this._getDeviceEntities(device.id);
    if (ents[0]?.platform) return `platform:${ents[0].platform}`;
    return "unknown";
  }

  _getDeviceIntegrationLabel(device) {
    const ce = this._getDeviceConfigEntry(device);
    if (ce) {
      return ce.title && ce.title.toLowerCase() !== ce.domain.toLowerCase()
        ? `${ce.domain}: ${ce.title}`
        : ce.domain;
    }
    const ents = this._getDeviceEntities(device.id);
    if (ents[0]?.platform) return ents[0].platform;
    return this._t.unknownIntegration;
  }

  _getDeviceIntegrationDomain(device) {
    const ce = this._getDeviceConfigEntry(device);
    if (ce?.domain) return ce.domain;
    const ents = this._getDeviceEntities(device.id);
    return ents[0]?.platform || "";
  }

  _isVirtualDevice(device) {
    if (device.entry_type === "service") return true;
    if (device.disabled_by) return true;
    const domain = this._getDeviceIntegrationDomain(device);
    if (domain && VIRTUAL_INTEGRATIONS.has(domain)) return true;
    const ents = this._getDeviceEntities(device.id);
    const hasChildDevices = this._devices.some((d) => d.via_device_id === device.id);
    if (ents.length === 0 && !hasChildDevices) return true;
    return false;
  }

  _isDeviceNeedsSetup(device) {
    const displayName = (device.name_by_user || device.name || "").trim();
    if (!device.area_id) return true;
    if (!device.name_by_user && isGenericDeviceName(displayName)) return true;
    if (isGenericDeviceName(displayName)) return true;

    const ents = this._getDeviceEntities(device.id).filter(
      (e) => !e.disabled_by && !e.hidden_by && !isIdentifyEntity(e)
    );
    const hasDeviceLabel = Array.isArray(device.labels) && device.labels.length > 0;
    const hasAnyEntityLabel = ents.some((e) => Array.isArray(e.labels) && e.labels.length > 0);
    // If device has controllable/primary entities but zero labels on both device & entities, treat as needs setup
    if (ents.length > 0 && !hasDeviceLabel && !hasAnyEntityLabel) return true;
    return false;
  }

  _getAreaById(areaId) {
    return this._areas.find((a) => a.area_id === areaId) || null;
  }

  _getLabelById(labelId) {
    return this._labels.find((l) => l.label_id === labelId) || null;
  }

  _getScopedDevices() {
    return this._devices.filter((d) => (this._hideVirtual ? !this._isVirtualDevice(d) : true));
  }

  _getFilteredDevices() {
    const q = this._search.trim().toLowerCase();
    return this._getScopedDevices()
      .filter((d) => {
        const needs = this._isDeviceNeedsSetup(d);
        if (this._tab === "needs" && !needs) return false;
        if (this._tab === "done" && needs) return false;
        if (this._integrationFilter && this._getDeviceIntegrationKey(d) !== this._integrationFilter) {
          return false;
        }
        const modelVal = (d.model || "").trim() || "__UNKNOWN__";
        if (this._modelFilter && modelVal !== this._modelFilter) return false;
        if (q) {
          const area = this._getAreaById(d.area_id);
          const ents = this._getDeviceEntities(d.id);
          const hay = [
            d.name,
            d.name_by_user,
            d.model,
            d.manufacturer,
            area?.name,
            this._getDeviceIntegrationLabel(d),
            ...ents.map((e) => `${e.entity_id} ${e.name || ""} ${e.original_name || ""}`),
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aNeeds = this._isDeviceNeedsSetup(a) ? 0 : 1;
        const bNeeds = this._isDeviceNeedsSetup(b) ? 0 : 1;
        if (aNeeds !== bNeeds) return aNeeds - bNeeds;
        const aName = (a.name_by_user || a.name || "").toLowerCase();
        const bName = (b.name_by_user || b.name || "").toLowerCase();
        return aName.localeCompare(bName);
      });
  }

  _getDeviceQuickCaps(deviceId) {
    const ents = this._getDeviceEntities(deviceId).filter((e) => !e.disabled_by);
    const lights = ents.filter((e) => getDomain(e.entity_id) === "light");
    const covers = ents.filter((e) => getDomain(e.entity_id) === "cover");
    const identifies = ents.filter((e) => isIdentifyEntity(e));
    const switches = ents.filter((e) => getDomain(e.entity_id) === "switch" && !e.hidden_by);
    return { lights, covers, identifies, switches, ents };
  }

  // -------------------- Hardware Identification & Safety --------------------

  async _flashLight(entityId) {
    if (!this._hass || !entityId) return;

    // If already flashing this entity, restore immediately
    if (this._activeTests.has(entityId)) {
      const existing = this._activeTests.get(entityId);
      clearTimeout(existing.timerId);
      this._activeTests.delete(entityId);
      await existing.restoreFn();
      this._toast(this._t.lightRestored, "info");
      this._render();
      return;
    }

    const st = this._hass.states?.[entityId];
    const wasOn = st?.state === "on";
    const origBrightness = st?.attributes?.brightness;
    const supportedModes = st?.attributes?.supported_color_modes || [];
    const supportsBrightness =
      Array.isArray(supportedModes) &&
      supportedModes.some((m) => m !== "onoff" && m !== "unknown");

    const seconds = this._flashSeconds;

    const restoreFn = async () => {
      try {
        if (wasOn) {
          const data = { entity_id: entityId };
          if (supportsBrightness && typeof origBrightness === "number") {
            data.brightness = origBrightness;
          }
          await this._hass.callService("light", "turn_on", data);
        } else {
          await this._hass.callService("light", "turn_off", { entity_id: entityId });
        }
      } catch (_err) {
        // Best-effort restore
      }
    };

    try {
      if (wasOn) {
        // Briefly blink off then back on at full brightness so user clearly spots it
        await this._hass.callService("light", "turn_off", { entity_id: entityId });
        await new Promise((r) => setTimeout(r, 550));
      }
      const onPayload = { entity_id: entityId };
      if (supportsBrightness) onPayload.brightness_pct = 100;
      await this._hass.callService("light", "turn_on", onPayload);

      const timerId = setTimeout(async () => {
        this._activeTests.delete(entityId);
        await restoreFn();
        this._render();
      }, seconds * 1000);

      this._activeTests.set(entityId, { timerId, restoreFn });
      this._toast(this._t.lightFlashing(seconds), "info");
      this._render();
    } catch (err) {
      this._toast(`${this._t.saveErrorToast}: ${err?.message || err}`, "error");
    }
  }

  async _jogCover(entityId) {
    if (!this._hass || !entityId) return;
    if (this._activeTests.has(entityId)) {
      const existing = this._activeTests.get(entityId);
      clearTimeout(existing.timerId);
      this._activeTests.delete(entityId);
      await existing.restoreFn();
      this._render();
      return;
    }

    const st = this._hass.states?.[entityId];
    const origPos = st?.attributes?.current_position;

    try {
      if (typeof origPos === "number") {
        const target = origPos >= 50 ? Math.max(0, origPos - 15) : Math.min(100, origPos + 15);
        await this._hass.callService("cover", "set_cover_position", {
          entity_id: entityId,
          position: target,
        });
        const restoreFn = async () => {
          try {
            await this._hass.callService("cover", "set_cover_position", {
              entity_id: entityId,
              position: origPos,
            });
          } catch (_err) {}
        };
        const timerId = setTimeout(async () => {
          this._activeTests.delete(entityId);
          await restoreFn();
          this._render();
        }, 4000);
        this._activeTests.set(entityId, { timerId, restoreFn });
        this._toast(this._t.coverJogged, "info");
      } else {
        await this._hass.callService("cover", "open_cover", { entity_id: entityId });
        const restoreFn = async () => {
          try {
            await this._hass.callService("cover", "stop_cover", { entity_id: entityId });
          } catch (_err) {}
        };
        const timerId = setTimeout(async () => {
          this._activeTests.delete(entityId);
          await restoreFn();
          this._render();
        }, 2500);
        this._activeTests.set(entityId, { timerId, restoreFn });
        this._toast(this._t.coverOpenStop, "info");
      }
      this._render();
    } catch (err) {
      this._toast(`${err?.message || err}`, "error");
    }
  }

  async _pressIdentify(entityId) {
    if (!this._hass || !entityId) return;
    try {
      await this._hass.callService("button", "press", { entity_id: entityId });
      this._toast(this._t.identifySent, "success");
    } catch (err) {
      this._toast(`${err?.message || err}`, "error");
    }
  }

  _promptTestSwitch(entityId, labelName) {
    this._confirmDialog = {
      title: this._t.confirmSwitchTitle,
      body: this._t.confirmSwitchBody(labelName || entityId, entityId),
      okLabel: this._t.confirmSwitchOk,
      danger: true,
      onConfirm: () => this._executeTestSwitch(entityId),
    };
    this._render();
  }

  async _executeTestSwitch(entityId) {
    if (!this._hass || !entityId) return;
    const st = this._hass.states?.[entityId];
    const wasOn = st?.state === "on";
    const restoreFn = async () => {
      try {
        await this._hass.callService("switch", wasOn ? "turn_on" : "turn_off", {
          entity_id: entityId,
        });
      } catch (_err) {}
    };

    try {
      await this._hass.callService("switch", wasOn ? "turn_off" : "turn_on", {
        entity_id: entityId,
      });
      const timerId = setTimeout(async () => {
        this._activeTests.delete(entityId);
        await restoreFn();
        this._render();
      }, 2000);
      this._activeTests.set(entityId, { timerId, restoreFn });
      this._toast(this._t.switchTested, "warn");
      this._render();
    } catch (err) {
      this._toast(`${err?.message || err}`, "error");
    }
  }

  async _restoreAllActiveTests(silent = false) {
    const entries = Array.from(this._activeTests.entries());
    this._activeTests.clear();
    for (const [, item] of entries) {
      clearTimeout(item.timerId);
      await item.restoreFn();
    }
    if (!silent && entries.length > 0) {
      this._toast(this._t.lightRestored, "info");
      this._render();
    }
  }

  // -------------------- Live Event Catcher --------------------

  async _toggleLiveCatch() {
    if (this._liveEnabled) {
      await this._stopLiveCatch();
    } else {
      await this._startLiveCatch();
    }
    this._render();
  }

  async _startLiveCatch() {
    if (!this._hass?.connection?.subscribeEvents) return;
    this._liveEnabled = true;
    try {
      const unsub = await this._hass.connection.subscribeEvents(
        (ev) => this._handleStateChanged(ev),
        "state_changed"
      );
      this._liveUnsub = unsub;
    } catch (err) {
      this._liveEnabled = false;
      this._toast(`Live Catch error: ${err?.message || err}`, "error");
    }
  }

  async _stopLiveCatch() {
    this._liveEnabled = false;
    const unsub = this._liveUnsub;
    this._liveUnsub = null;
    if (typeof unsub === "function") {
      try {
        await unsub();
      } catch (_err) {}
    }
  }

  _handleStateChanged(ev) {
    if (!this._liveEnabled) return;
    const entityId = ev?.data?.entity_id;
    const newState = ev?.data?.new_state;
    const oldState = ev?.data?.old_state;
    if (!entityId || !newState) return;

    const domain = getDomain(entityId);
    // Focus on interactive/triggerable domains so noisy numeric telemetry doesn't flood the banner
    const allowedDomains = new Set(["event", "binary_sensor", "switch", "light", "cover", "button", "lock"]);
    if (!allowedDomains.has(domain)) return;

    // Ignore transitions where state string didn't change (except event entities where event_type/timestamp changes)
    if (domain !== "event" && oldState && oldState.state === newState.state) return;
    if (newState.state === "unavailable" || newState.state === "unknown") return;

    const regEntity = this._entities.find((e) => e.entity_id === entityId);
    if (!regEntity?.device_id) return;

    const device = this._devices.find((d) => d.id === regEntity.device_id);
    if (!device) return;
    if (this._hideVirtual && this._isVirtualDevice(device)) return;

    const detail =
      domain === "event"
        ? newState.attributes?.event_type || newState.state
        : `${oldState?.state ?? "?"} → ${newState.state}`;

    // Deduplicate same device at top, keep max 4
    this._liveEvents = [
      {
        deviceId: device.id,
        deviceName: device.name_by_user || device.name || device.id,
        entityId,
        detail,
        ts: new Date().toLocaleTimeString(),
      },
      ...this._liveEvents.filter((item) => item.deviceId !== device.id),
    ].slice(0, 4);

    if (!this._editor) {
      this._render();
    } else {
      // Update live list banner quietly without disturbing editor inputs
      this._renderLiveEventsOnly();
    }
  }

  _renderLiveEventsOnly() {
    const container = this.shadowRoot?.querySelector(".qo-live-list");
    if (!container) return;
    container.innerHTML = this._renderLiveItemsHtml();
  }

  // -------------------- Device Editor --------------------

  async _openEditor(deviceId, autoFlash = false) {
    const device = this._devices.find((d) => d.id === deviceId);
    if (!device) return;

    const rawEntities = this._getDeviceEntities(device.id);
    const wasOrganized = !this._isDeviceNeedsSetup(device);

    // Fetch full entity details (specifically `aliases`) in parallel via config/entity_registry/get
    const aliasMap = new Map();
    const aliasLoadedSet = new Set();
    if (this._hass) {
      const results = await Promise.allSettled(
        rawEntities.map((e) =>
          this._hass.callWS({ type: "config/entity_registry/get", entity_id: e.entity_id })
        )
      );
      results.forEach((res, idx) => {
        const eid = rawEntities[idx].entity_id;
        if (res.status === "fulfilled" && res.value) {
          aliasLoadedSet.add(eid);
          aliasMap.set(eid, Array.isArray(res.value.aliases) ? res.value.aliases : []);
        }
      });
    }

    const primaryEntities = rawEntities.filter((e) => isPrimaryControllable(e));
    const isSinglePrimary = primaryEntities.length === 1;
    const hasIdentify = rawEntities.some((e) => isIdentifyEntity(e));

    const areaObj = this._getAreaById(device.area_id);
    const draft = {
      deviceId: device.id,
      originalDevice: device,
      wasOrganized,
      areaId: device.area_id || "",
      nameByUser: device.name_by_user || device.name || "",
      deviceLabels: new Set(device.labels || []),
      strategy: wasOrganized ? "keep" : "smart", // smart | keep | manual
      entityIdLocked: wasOrganized,
      autoHideIdentify: hasIdentify,
      isSinglePrimary,
      entities: rawEntities.map((e) => {
        const isIdBtn = isIdentifyEntity(e);
        const origAliases = aliasLoadedSet.has(e.entity_id)
          ? aliasMap.get(e.entity_id)
          : Array.isArray(e.aliases)
          ? e.aliases
          : [];
        const isExposed = Boolean(this._exposedMap?.[e.entity_id]?.conversation);

        // Single-primary anti-duplicate convention: blank name inherits device name cleanly
        let initialName = e.name ?? "";
        if (isSinglePrimary && isPrimaryControllable(e) && !e.name) {
          initialName = "";
        }

        return {
          origEntityId: e.entity_id,
          newEntityId: e.entity_id,
          origName: e.name ?? null,
          hasEntityName: Boolean(e.has_entity_name),
          originalName: e.original_name || "",
          name: initialName,
          aliasesText: origAliases.join(", "),
          aliasesLoaded: aliasLoadedSet.has(e.entity_id) || Array.isArray(e.aliases),
          aliasesTouched: false,
          labels: new Set(e.labels || []),
          hidden: Boolean(e.hidden_by),
          origHidden: Boolean(e.hidden_by),
          disabled: Boolean(e.disabled_by),
          isIdentify: isIdBtn,
          assistExpose: isExposed,
          origAssistExpose: isExposed,
        };
      }),
    };

    this._editor = draft;
    this._showDisabledEntities = false;
    if (draft.strategy === "smart" && !draft.entityIdLocked) {
      this._recomputeSmartEntityIds(draft, areaObj?.name || "");
    }
    this._render();

    if (autoFlash) {
      const caps = this._getDeviceQuickCaps(device.id);
      if (caps.lights[0]) {
        this._flashLight(caps.lights[0].entity_id);
      }
    }
  }

  _recomputeSmartEntityIds(draft, overrideAreaName) {
    if (!draft || draft.entityIdLocked || draft.strategy !== "smart") return;
    const areaName =
      overrideAreaName !== undefined
        ? overrideAreaName
        : this._getAreaById(draft.areaId)?.name || "";

    // Build full collision set excluding this device's own original entity_ids
    const ownOrigIds = new Set(draft.entities.map((e) => e.origEntityId));
    const takenIds = new Set();
    for (const e of this._entities) {
      if (!ownOrigIds.has(e.entity_id)) {
        takenIds.add(e.entity_id);
      }
    }

    for (const entDraft of draft.entities) {
      if (entDraft.disabled) continue;
      if (entDraft.isIdentify) {
        // Keep identify button ID stable or neat without getting in the way
        takenIds.add(entDraft.origEntityId);
        continue;
      }
      const nextId = buildSmartEntityId({
        entity: {
          entity_id: entDraft.origEntityId,
          original_name: entDraft.originalName,
        },
        areaName,
        deviceName: draft.nameByUser,
        suffixName: entDraft.name,
        isSinglePrimary: draft.isSinglePrimary && !entDraft.isIdentify,
        takenIds,
      });
      entDraft.newEntityId = nextId;
      takenIds.add(nextId);
    }
  }

  _applyAlwaysOnGuard(entityIdx) {
    if (!this._editor) return;
    const ent = this._editor.entities[entityIdx];
    if (!ent) return;

    ent.hidden = true;
    ent.assistExpose = false;

    // Auto-select protection label(s) if present in HA
    let matchedGuard = false;
    for (const lbl of this._labels) {
      const text = `${lbl.label_id} ${lbl.name}`;
      if (ALWAYS_ON_LABEL_RE.test(text)) {
        ent.labels.add(lbl.label_id);
        matchedGuard = true;
      } else if (AUTO_OFF_LABEL_RE.test(text)) {
        ent.labels.delete(lbl.label_id);
      }
    }

    this._toast(
      matchedGuard ? this._t.alwaysOnApplied : this._t.alwaysOnNoLabel,
      matchedGuard ? "success" : "warn"
    );
    this._render();
  }

  async _saveEditor(mode = "close") {
    if (!this._editor || !this._hass || this._saving) return;
    const draft = this._editor;

    // Snapshot candidate next devices BEFORE save mutates lists
    const currentList = this._getFilteredDevices();
    const curIdx = currentList.findIndex((d) => d.id === draft.deviceId);
    const remainingAfter = currentList.filter(
      (d, idx) => d.id !== draft.deviceId && (idx > curIdx || this._isDeviceNeedsSetup(d))
    );
    const nextDevice = remainingAfter[0] || null;
    const nextLightDevice =
      remainingAfter.find((d) => this._getDeviceQuickCaps(d.id).lights.length > 0) || null;

    this._saving = true;
    this._render();

    try {
      // Stop any active test on this device's entities cleanly before saving
      for (const ent of draft.entities) {
        if (this._activeTests.has(ent.origEntityId)) {
          const item = this._activeTests.get(ent.origEntityId);
          clearTimeout(item.timerId);
          this._activeTests.delete(ent.origEntityId);
          await item.restoreFn();
        }
      }

      // 1. Update Device Registry
      const trimmedDevName = draft.nameByUser.trim();
      await this._hass.callWS({
        type: "config/device_registry/update",
        device_id: draft.deviceId,
        name_by_user: trimmedDevName || null,
        area_id: draft.areaId || null,
        labels: Array.from(draft.deviceLabels),
      });

      // 2. Update Entity Registry + Assist Exposure
      for (const ent of draft.entities) {
        if (ent.disabled) continue;

        const targetHidden = ent.isIdentify && draft.autoHideIdentify ? true : ent.hidden;
        const payload = {
          type: "config/entity_registry/update",
          entity_id: ent.origEntityId,
          labels: Array.from(ent.labels),
          hidden_by: targetHidden ? "user" : null,
        };

        // Name handling: preserve anti-duplicate blank override when has_entity_name + original_name
        const trimmedEntName = ent.name.trim();
        if (trimmedEntName) {
          payload.name = trimmedEntName;
        } else if (draft.isSinglePrimary && ent.hasEntityName && ent.originalName && !ent.isIdentify) {
          payload.name = "";
        } else if (ent.origName !== null) {
          payload.name = null;
        }

        // Aliases handling: never wipe aliases if not loaded and untouched
        if (ent.aliasesLoaded || ent.aliasesTouched) {
          const parsedAliases = ent.aliasesText
            .split(/[,，\n]+/)
            .map((s) => s.trim())
            .filter(Boolean);
          payload.aliases = parsedAliases;
        }

        // Entity ID rename (only if unlocked & changed & valid)
        let finalEntityId = ent.origEntityId;
        const cleanNewId = ent.newEntityId.trim().toLowerCase();
        if (
          !draft.entityIdLocked &&
          draft.strategy !== "keep" &&
          cleanNewId &&
          cleanNewId !== ent.origEntityId &&
          cleanNewId.startsWith(`${getDomain(ent.origEntityId)}.`)
        ) {
          payload.new_entity_id = cleanNewId;
          finalEntityId = cleanNewId;
        }

        await this._hass.callWS(payload);

        // 3. Assist Exposure diff (always use finalEntityId AFTER potential rename!)
        const desiredExpose = targetHidden ? false : ent.assistExpose;
        if (this._exposeApiSupported && desiredExpose !== ent.origAssistExpose) {
          try {
            await this._hass.callWS({
              type: "homeassistant/expose_entity",
              assistants: ["conversation"],
              entity_ids: [finalEntityId],
              should_expose: desiredExpose,
            });
          } catch (_err) {
            // Do not abort whole save if conversation expose fails on an older HA
          }
        }
      }

      this._toast(this._t.savedToast, "success");
      this._editor = null;
      this._saving = false;
      await this._loadAll();

      if (mode === "next") {
        if (nextDevice) {
          await this._openEditor(nextDevice.id, false);
        } else {
          this._toast(this._t.noNextDevice, "success");
        }
      } else if (mode === "flashNext") {
        if (nextLightDevice) {
          await this._openEditor(nextLightDevice.id, true);
        } else {
          this._toast(this._t.noNextLight, "success");
        }
      }
    } catch (err) {
      this._saving = false;
      this._toast(`${this._t.saveErrorToast}: ${err?.message || err}`, "error");
      this._render();
    }
  }

  // -------------------- In-panel Area & Label Creation --------------------

  async _submitNewArea() {
    if (!this._areaModal || !this._hass) return;
    const name = this._areaModal.name.trim();
    if (!name) {
      this._toast(this._t.requiredField, "warn");
      return;
    }
    const payload = {
      type: "config/area_registry/create",
      name,
    };
    if (this._areaModal.icon.trim()) payload.icon = this._areaModal.icon.trim();
    const aliases = this._areaModal.aliases
      .split(/[,，\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (aliases.length > 0) payload.aliases = aliases;
    if (this._areaModal.labels.size > 0) payload.labels = Array.from(this._areaModal.labels);

    try {
      const created = await this._hass.callWS(payload);
      this._areas = [...this._areas, created];
      if (this._editor && created?.area_id) {
        this._editor.areaId = created.area_id;
        this._recomputeSmartEntityIds(this._editor);
      }
      this._areaModal = null;
      this._toast(this._t.areaCreated, "success");
      this._render();
    } catch (err) {
      this._toast(`${err?.message || err}`, "error");
    }
  }

  async _submitNewLabel() {
    if (!this._labelModal || !this._hass) return;
    const name = this._labelModal.name.trim();
    if (!name) {
      this._toast(this._t.requiredField, "warn");
      return;
    }
    const payload = {
      type: "config/label_registry/create",
      name,
      color: this._labelModal.color || "blue",
    };
    if (this._labelModal.icon.trim()) payload.icon = this._labelModal.icon.trim();
    if (this._labelModal.description.trim()) {
      payload.description = this._labelModal.description.trim();
    }

    try {
      const created = await this._hass.callWS(payload);
      this._labels = [...this._labels, created];
      this._labelModal = null;
      this._toast(this._t.labelCreated, "success");
      this._render();
    } catch (err) {
      this._toast(`${err?.message || err}`, "error");
    }
  }

  // -------------------- Export devices.yaml --------------------

  _generateDevicesYaml(scope = "visible") {
    const baseDevices =
      scope === "done"
        ? this._getScopedDevices().filter((d) => !this._isDeviceNeedsSetup(d))
        : this._getFilteredDevices();

    const lines = [
      `# Exported by Quick Onboard v${PANEL_VERSION}`,
      `# Generated at: ${new Date().toISOString()}`,
      `# Total devices: ${baseDevices.length}`,
      "",
      "devices:",
    ];

    for (const d of baseDevices) {
      const area = this._getAreaById(d.area_id);
      const displayName = d.name_by_user || d.name || d.id;
      const integration = this._getDeviceIntegrationDomain(d) || "unknown";
      const status = this._isDeviceNeedsSetup(d) ? "pending" : "registered";
      const ents = this._getDeviceEntities(d.id).filter((e) => !e.disabled_by);

      lines.push(`  - device_id: ${yamlScalar(d.id)}`);
      lines.push(`    name: ${yamlScalar(displayName)}`);
      if (d.manufacturer) lines.push(`    manufacturer: ${yamlScalar(d.manufacturer)}`);
      if (d.model) lines.push(`    model: ${yamlScalar(d.model)}`);
      lines.push(`    integration: ${yamlScalar(integration)}`);
      if (d.area_id) lines.push(`    area_id: ${yamlScalar(d.area_id)}`);
      if (area?.name) lines.push(`    area_name: ${yamlScalar(area.name)}`);
      lines.push(`    status: ${yamlScalar(status)}`);
      if (Array.isArray(d.labels) && d.labels.length > 0) {
        lines.push(`    labels: ${yamlInlineList(d.labels)}`);
      }
      if (ents.length === 0) {
        lines.push("    entities: []");
      } else {
        lines.push("    entities:");
        for (const e of ents) {
          lines.push(`      - entity_id: ${yamlScalar(e.entity_id)}`);
          if (e.name) lines.push(`        name: ${yamlScalar(e.name)}`);
          if (Array.isArray(e.aliases) && e.aliases.length > 0) {
            lines.push(`        aliases: ${yamlInlineList(e.aliases)}`);
          }
          if (Array.isArray(e.labels) && e.labels.length > 0) {
            lines.push(`        labels: ${yamlInlineList(e.labels)}`);
          }
          if (this._exposeApiSupported) {
            const exposed = Boolean(this._exposedMap?.[e.entity_id]?.conversation);
            lines.push(`        assist_exposed: ${exposed}`);
          }
          if (e.hidden_by) {
            lines.push("        hidden: true");
          }
        }
      }
      lines.push("");
    }
    return lines.join("\n");
  }

  async _copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        this._toast(this._t.copiedToast, "success");
        return;
      }
    } catch (_err) {}
    // Fallback for HTTP LAN HA URLs
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      this._toast(ok ? this._t.copiedToast : this._t.copyFailedToast, ok ? "success" : "warn");
    } catch (_err) {
      this._toast(this._t.copyFailedToast, "warn");
    }
  }

  _downloadYaml(text) {
    const blob = new Blob([text], { type: "text/yaml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "devices.yaml";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // -------------------- Event Delegation --------------------

  _onKeyDown(ev) {
    if (ev.key !== "Escape") return;
    if (this._confirmDialog) {
      this._confirmDialog = null;
      this._render();
    } else if (this._areaModal) {
      this._areaModal = null;
      this._render();
    } else if (this._labelModal) {
      this._labelModal = null;
      this._render();
    } else if (this._exportModal) {
      this._exportModal = null;
      this._render();
    } else if (this._editor && !this._saving) {
      this._editor = null;
      this._render();
    }
  }

  async _onClick(ev) {
    const el = ev.target.closest("[data-action]");
    if (!el) return;
    const action = el.dataset.action;

    switch (action) {
      case "toggle-menu":
        this.dispatchEvent(new CustomEvent("hass-toggle-menu", { bubbles: true, composed: true }));
        break;
      case "toggle-lang":
        this._lang = this._lang === "en" ? "zh" : "en";
        this._render();
        break;
      case "refresh":
        await this._loadAll();
        break;
      case "toggle-live":
        await this._toggleLiveCatch();
        break;
      case "clear-live":
        this._liveEvents = [];
        this._render();
        break;
      case "restore-all":
        await this._restoreAllActiveTests();
        break;
      case "set-tab":
        this._tab = el.dataset.tab;
        this._render();
        break;
      case "open-area-modal":
        this._areaModal = { name: "", icon: "mdi:sofa", aliases: "", labels: new Set() };
        this._render();
        break;
      case "close-area-modal":
        this._areaModal = null;
        this._render();
        break;
      case "toggle-area-modal-label":
        if (this._areaModal) {
          const lid = el.dataset.labelId;
          if (this._areaModal.labels.has(lid)) this._areaModal.labels.delete(lid);
          else this._areaModal.labels.add(lid);
          this._render();
        }
        break;
      case "submit-area":
        await this._submitNewArea();
        break;
      case "open-label-modal":
        this._labelModal = { name: "", color: "blue", icon: "mdi:tag", description: "" };
        this._render();
        break;
      case "close-label-modal":
        this._labelModal = null;
        this._render();
        break;
      case "pick-label-color":
        if (this._labelModal) {
          this._labelModal.color = el.dataset.color;
          this._render();
        }
        break;
      case "submit-label":
        await this._submitNewLabel();
        break;
      case "open-export":
        this._exportModal = { scope: "visible" };
        this._render();
        break;
      case "close-export":
        this._exportModal = null;
        this._render();
        break;
      case "set-export-scope":
        if (this._exportModal) {
          this._exportModal.scope = el.dataset.scope;
          this._render();
        }
        break;
      case "copy-yaml":
        await this._copyText(this._generateDevicesYaml(this._exportModal?.scope || "visible"));
        break;
      case "download-yaml":
        this._downloadYaml(this._generateDevicesYaml(this._exportModal?.scope || "visible"));
        break;
      case "flash-light":
        await this._flashLight(el.dataset.entityId);
        break;
      case "jog-cover":
        await this._jogCover(el.dataset.entityId);
        break;
      case "press-identify":
        await this._pressIdentify(el.dataset.entityId);
        break;
      case "test-switch":
        this._promptTestSwitch(el.dataset.entityId, el.dataset.name);
        break;
      case "open-editor":
        await this._openEditor(el.dataset.deviceId, false);
        break;
      case "close-editor":
        if (!this._saving) {
          this._editor = null;
          this._render();
        }
        break;
      case "editor-pick-area":
        if (this._editor) {
          this._editor.areaId = el.dataset.areaId;
          this._recomputeSmartEntityIds(this._editor);
          this._render();
        }
        break;
      case "editor-prepend-area":
        if (this._editor) {
          const area = this._getAreaById(this._editor.areaId);
          if (area && !this._editor.nameByUser.startsWith(area.name)) {
            const cur = this._editor.nameByUser.trim();
            this._editor.nameByUser = isGenericDeviceName(cur) ? area.name : `${area.name}${cur}`;
            this._recomputeSmartEntityIds(this._editor);
            this._render();
          }
        }
        break;
      case "editor-toggle-device-label":
        if (this._editor) {
          const lid = el.dataset.labelId;
          if (this._editor.deviceLabels.has(lid)) this._editor.deviceLabels.delete(lid);
          else this._editor.deviceLabels.add(lid);
          this._render();
        }
        break;
      case "editor-set-strategy":
        if (this._editor) {
          const nextStrategy = el.dataset.strategy;
          if (this._editor.entityIdLocked && nextStrategy !== "keep") {
            this._promptUnlockEntityId(nextStrategy);
          } else {
            this._editor.strategy = nextStrategy;
            if (nextStrategy === "keep") {
              for (const ent of this._editor.entities) ent.newEntityId = ent.origEntityId;
            } else if (nextStrategy === "smart") {
              this._recomputeSmartEntityIds(this._editor);
            }
            this._render();
          }
        }
        break;
      case "editor-unlock-ids":
        this._promptUnlockEntityId("smart");
        break;
      case "editor-toggle-entity-label":
        if (this._editor) {
          const idx = Number(el.dataset.idx);
          const lid = el.dataset.labelId;
          const ent = this._editor.entities[idx];
          if (ent) {
            if (ent.labels.has(lid)) ent.labels.delete(lid);
            else ent.labels.add(lid);
            this._render();
          }
        }
        break;
      case "editor-always-on-guard":
        this._applyAlwaysOnGuard(Number(el.dataset.idx));
        break;
      case "toggle-disabled-entities":
        this._showDisabledEntities = !this._showDisabledEntities;
        this._render();
        break;
      case "save-close":
        await this._saveEditor("close");
        break;
      case "save-next":
        await this._saveEditor("next");
        break;
      case "save-flash-next":
        await this._saveEditor("flashNext");
        break;
      case "confirm-cancel":
        this._confirmDialog = null;
        this._render();
        break;
      case "confirm-ok": {
        const fn = this._confirmDialog?.onConfirm;
        this._confirmDialog = null;
        this._render();
        if (typeof fn === "function") await fn();
        break;
      }
      default:
        break;
    }
  }

  _promptUnlockEntityId(targetStrategy = "smart") {
    this._confirmDialog = {
      title: this._t.confirmUnlockTitle,
      body: this._t.confirmUnlockBody,
      okLabel: this._t.confirmUnlockOk,
      danger: false,
      onConfirm: () => {
        if (!this._editor) return;
        this._editor.entityIdLocked = false;
        this._editor.strategy = targetStrategy;
        if (targetStrategy === "smart") {
          this._recomputeSmartEntityIds(this._editor);
        }
        this._render();
      },
    };
    this._render();
  }

  _onInput(ev) {
    const el = ev.target;
    const field = el.dataset?.field;
    if (!field) return;

    switch (field) {
      case "search":
        this._search = el.value;
        this._renderDeviceListOnly();
        break;
      case "editor-device-name":
        if (this._editor) {
          this._editor.nameByUser = el.value;
          if (this._editor.strategy === "smart" && !this._editor.entityIdLocked) {
            this._recomputeSmartEntityIds(this._editor);
            this._syncEditorEntityIdInputs();
          }
        }
        break;
      case "editor-entity-name":
        if (this._editor) {
          const idx = Number(el.dataset.idx);
          const ent = this._editor.entities[idx];
          if (ent) {
            ent.name = el.value;
            if (this._editor.strategy === "smart" && !this._editor.entityIdLocked) {
              this._recomputeSmartEntityIds(this._editor);
              this._syncEditorEntityIdInputs();
            }
          }
        }
        break;
      case "editor-entity-id":
        if (this._editor) {
          const idx = Number(el.dataset.idx);
          const ent = this._editor.entities[idx];
          if (ent) {
            ent.newEntityId = el.value;
            this._editor.strategy = "manual";
          }
        }
        break;
      case "editor-entity-aliases":
        if (this._editor) {
          const idx = Number(el.dataset.idx);
          const ent = this._editor.entities[idx];
          if (ent) {
            ent.aliasesText = el.value;
            ent.aliasesTouched = true;
          }
        }
        break;
      case "area-name":
        if (this._areaModal) this._areaModal.name = el.value;
        break;
      case "area-icon":
        if (this._areaModal) this._areaModal.icon = el.value;
        break;
      case "area-aliases":
        if (this._areaModal) this._areaModal.aliases = el.value;
        break;
      case "label-name":
        if (this._labelModal) this._labelModal.name = el.value;
        break;
      case "label-icon":
        if (this._labelModal) this._labelModal.icon = el.value;
        break;
      case "label-desc":
        if (this._labelModal) this._labelModal.description = el.value;
        break;
      default:
        break;
    }
  }

  _onChange(ev) {
    const el = ev.target;
    const field = el.dataset?.field;
    if (!field) return;

    switch (field) {
      case "integration-filter":
        this._integrationFilter = el.value;
        this._render();
        break;
      case "model-filter":
        this._modelFilter = el.value;
        this._render();
        break;
      case "group-by-model":
        this._groupByModel = el.checked;
        this._render();
        break;
      case "hide-virtual":
        this._hideVirtual = el.checked;
        this._render();
        break;
      case "editor-auto-hide-identify":
        if (this._editor) {
          this._editor.autoHideIdentify = el.checked;
          this._render();
        }
        break;
      case "editor-entity-assist":
        if (this._editor) {
          const ent = this._editor.entities[Number(el.dataset.idx)];
          if (ent) ent.assistExpose = el.checked;
        }
        break;
      case "editor-entity-hidden":
        if (this._editor) {
          const ent = this._editor.entities[Number(el.dataset.idx)];
          if (ent) {
            ent.hidden = el.checked;
            this._render();
          }
        }
        break;
      default:
        break;
    }
  }

  _syncEditorEntityIdInputs() {
    if (!this._editor || !this.shadowRoot) return;
    const inputs = this.shadowRoot.querySelectorAll('input[data-field="editor-entity-id"]');
    for (const inp of inputs) {
      const idx = Number(inp.dataset.idx);
      const ent = this._editor.entities[idx];
      if (ent && document.activeElement !== inp) {
        inp.value = ent.newEntityId;
      }
    }
  }

  _patchLiveStates() {
    if (!this.shadowRoot || !this._hass?.states) return;
    const els = this.shadowRoot.querySelectorAll("[data-live-state]");
    for (const el of els) {
      const eid = el.dataset.liveState;
      const st = this._hass.states[eid];
      if (st) {
        const unit = st.attributes?.unit_of_measurement ? ` ${st.attributes.unit_of_measurement}` : "";
        el.textContent = `${st.state}${unit}`;
      }
    }
  }

  // -------------------- Renderers --------------------

  _renderLiveItemsHtml() {
    return this._liveEvents
      .map(
        (ev) => `
        <div class="qo-live-item">
          <div class="qo-live-meta">
            <strong>${escapeHtml(ev.deviceName)}</strong>
            <span class="qo-live-sub">${escapeHtml(ev.entityId)} · ${escapeHtml(ev.detail)} · ${escapeHtml(ev.ts)}</span>
          </div>
          <button class="qo-btn qo-btn-primary qo-btn-sm" data-action="open-editor" data-device-id="${escapeHtml(ev.deviceId)}">
            ${escapeHtml(this._t.editNow)}
          </button>
        </div>`
      )
      .join("");
  }

  _renderDeviceCardHtml(device) {
    const t = this._t;
    const displayName = device.name_by_user || device.name || device.id;
    const needs = this._isDeviceNeedsSetup(device);
    const area = this._getAreaById(device.area_id);
    const caps = this._getDeviceQuickCaps(device.id);
    const integrationLabel = this._getDeviceIntegrationLabel(device);

    // Collect labels from device + visible entities for preview
    const labelIds = new Set(device.labels || []);
    for (const e of caps.ents) {
      for (const lid of e.labels || []) labelIds.add(lid);
    }

    // Domain summary counts
    const domainCounts = new Map();
    for (const e of caps.ents) {
      if (e.hidden_by) continue;
      const dom = getDomain(e.entity_id);
      domainCounts.set(dom, (domainCounts.get(dom) || 0) + 1);
    }

    const domainBadges = Array.from(domainCounts.entries())
      .map(([dom, cnt]) => `<span class="qo-badge">${DOMAIN_ICONS[dom] || "⚙️"} ${escapeHtml(dom)} ×${cnt}</span>`)
      .join("");

    const labelChips = Array.from(labelIds)
      .slice(0, 5)
      .map((lid) => {
        const lbl = this._getLabelById(lid);
        if (!lbl) return "";
        const col = resolveColor(lbl.color);
        return `<span class="qo-label-chip" style="background:${col}22;color:${col};border-color:${col}55">${escapeHtml(lbl.name)}</span>`;
      })
      .join("");

    // Quick hardware test actions
    const quickButtons = [];
    if (caps.lights[0]) {
      const lid = caps.lights[0].entity_id;
      const active = this._activeTests.has(lid);
      quickButtons.push(
        `<button class="qo-btn qo-btn-sm ${active ? "qo-btn-warn" : ""}" data-action="flash-light" data-entity-id="${escapeHtml(lid)}">${
          active ? escapeHtml(t.flashing) : escapeHtml(t.flashLight(this._flashSeconds))
        }</button>`
      );
    }
    if (caps.covers[0]) {
      const cid = caps.covers[0].entity_id;
      quickButtons.push(
        `<button class="qo-btn qo-btn-sm" data-action="jog-cover" data-entity-id="${escapeHtml(cid)}">${escapeHtml(t.jogCover)}</button>`
      );
    }
    if (caps.identifies[0]) {
      const bid = caps.identifies[0].entity_id;
      quickButtons.push(
        `<button class="qo-btn qo-btn-sm" data-action="press-identify" data-entity-id="${escapeHtml(bid)}">${escapeHtml(t.identify)}</button>`
      );
    }
    if (caps.switches[0] && !caps.lights[0] && !caps.covers[0]) {
      const sid = caps.switches[0].entity_id;
      quickButtons.push(
        `<button class="qo-btn qo-btn-sm qo-btn-warn" data-action="test-switch" data-entity-id="${escapeHtml(sid)}" data-name="${escapeHtml(displayName)}">${escapeHtml(t.testSwitch)}</button>`
      );
    }

    return `
      <div class="qo-card">
        <div class="qo-card-top">
          <div class="qo-card-title-wrap">
            <div class="qo-card-name">
              <span class="qo-dot ${needs ? "qo-dot-todo" : "qo-dot-done"}"></span>
              <span>${escapeHtml(displayName)}</span>
            </div>
            <div class="qo-card-meta">
              ${device.manufacturer ? `<span>${escapeHtml(device.manufacturer)}</span>` : ""}
              ${device.model ? `<span>· ${escapeHtml(device.model)}</span>` : ""}
              <span>· ${escapeHtml(integrationLabel)}</span>
            </div>
          </div>
          <span class="qo-badge ${area ? "qo-badge-area" : "qo-badge-warn"}">
            ${area ? escapeHtml(area.name) : escapeHtml(t.unassignedArea)}
          </span>
        </div>

        <div class="qo-badges">
          ${domainBadges}
          ${labelChips}
        </div>

        <div class="qo-card-actions">
          ${quickButtons.join("")}
          <button class="qo-btn qo-btn-sm qo-btn-primary qo-btn-edit" data-action="open-editor" data-device-id="${escapeHtml(device.id)}">
            ✏️ ${escapeHtml(t.edit)}
          </button>
        </div>
      </div>`;
  }

  _renderDevicesSectionHtml(filtered) {
    if (filtered.length === 0) {
      return `<div class="qo-empty">${escapeHtml(this._t.noDevices)}</div>`;
    }
    if (!this._groupByModel) {
      return `<div class="qo-grid">${filtered.map((d) => this._renderDeviceCardHtml(d)).join("")}</div>`;
    }

    // Group by model
    const groups = new Map();
    for (const d of filtered) {
      const key = (d.model || "").trim() || this._t.unknownModel;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(d);
    }

    return Array.from(groups.entries())
      .sort((a, b) => b[1].length - a[1].length)
      .map(
        ([model, list]) => `
        <div class="qo-group-header">
          <span>📦 ${escapeHtml(model)}</span>
          <span>${list.length}</span>
        </div>
        <div class="qo-grid">${list.map((d) => this._renderDeviceCardHtml(d)).join("")}</div>`
      )
      .join("");
  }

  _renderDeviceListOnly() {
    const slot = this.shadowRoot?.querySelector("#qo-device-list");
    if (!slot) return;
    slot.innerHTML = this._renderDevicesSectionHtml(this._getFilteredDevices());
  }

  _renderEditorModalHtml() {
    const draft = this._editor;
    if (!draft) return "";
    const t = this._t;
    const dev = draft.originalDevice;
    const caps = this._getDeviceQuickCaps(dev.id);
    const activeEntities = draft.entities
      .map((ent, idx) => ({ ent, idx }))
      .filter(({ ent }) => !ent.disabled);
    const disabledEntities = draft.entities
      .map((ent, idx) => ({ ent, idx }))
      .filter(({ ent }) => ent.disabled);

    // Quick test buttons in editor header
    const headerQuick = [];
    if (caps.lights[0]) {
      const lid = caps.lights[0].entity_id;
      const active = this._activeTests.has(lid);
      headerQuick.push(
        `<button class="qo-btn qo-btn-sm ${active ? "qo-btn-warn" : ""}" data-action="flash-light" data-entity-id="${escapeHtml(lid)}">${
          active ? escapeHtml(t.flashing) : escapeHtml(t.flashLight(this._flashSeconds))
        }</button>`
      );
    }
    if (caps.covers[0]) {
      headerQuick.push(
        `<button class="qo-btn qo-btn-sm" data-action="jog-cover" data-entity-id="${escapeHtml(caps.covers[0].entity_id)}">${escapeHtml(t.jogCover)}</button>`
      );
    }
    if (caps.identifies[0]) {
      headerQuick.push(
        `<button class="qo-btn qo-btn-sm" data-action="press-identify" data-entity-id="${escapeHtml(caps.identifies[0].entity_id)}">${escapeHtml(t.identify)}</button>`
      );
    }

    const renderEntityRow = ({ ent, idx }) => {
      const domain = getDomain(ent.origEntityId);
      const st = this._hass?.states?.[ent.origEntityId];
      const liveText = st
        ? `${st.state}${st.attributes?.unit_of_measurement ? " " + st.attributes.unit_of_measurement : ""}`
        : "";
      const effectiveHidden = ent.isIdentify && draft.autoHideIdentify ? true : ent.hidden;
      const idReadonly = draft.entityIdLocked || draft.strategy === "keep" || ent.disabled;

      // Inline test button per entity
      let inlineTestBtn = "";
      if (domain === "light") {
        const active = this._activeTests.has(ent.origEntityId);
        inlineTestBtn = `<button class="qo-btn qo-btn-sm ${active ? "qo-btn-warn" : ""}" data-action="flash-light" data-entity-id="${escapeHtml(ent.origEntityId)}">${
          active ? escapeHtml(t.flashing) : escapeHtml(t.flashLight(this._flashSeconds))
        }</button>`;
      } else if (domain === "cover") {
        inlineTestBtn = `<button class="qo-btn qo-btn-sm" data-action="jog-cover" data-entity-id="${escapeHtml(ent.origEntityId)}">${escapeHtml(t.jogCover)}</button>`;
      } else if (domain === "button") {
        inlineTestBtn = `<button class="qo-btn qo-btn-sm" data-action="press-identify" data-entity-id="${escapeHtml(ent.origEntityId)}">${escapeHtml(t.identify)}</button>`;
      } else if (domain === "switch") {
        inlineTestBtn = `
          <button class="qo-btn qo-btn-sm qo-btn-warn" data-action="test-switch" data-entity-id="${escapeHtml(ent.origEntityId)}" data-name="${escapeHtml(ent.name || draft.nameByUser)}">${escapeHtml(t.testSwitch)}</button>
          <button class="qo-btn qo-btn-sm qo-btn-success" data-action="editor-always-on-guard" data-idx="${idx}">${escapeHtml(t.alwaysOnGuard)}</button>
        `;
      }

      const entityLabelsHtml = this._labels
        .map((lbl) => {
          const sel = ent.labels.has(lbl.label_id);
          const col = resolveColor(lbl.color);
          const style = sel ? `background:${col};border-color:${col};` : `border-color:${col}66;`;
          return `<button type="button" class="qo-label-chip selectable ${sel ? "selected" : ""}" style="${style}" data-action="editor-toggle-entity-label" data-idx="${idx}" data-label-id="${escapeHtml(lbl.label_id)}">${escapeHtml(lbl.name)}</button>`;
        })
        .join("");

      return `
        <div class="qo-entity-box ${effectiveHidden ? "is-hidden-entity" : ""}">
          <div class="qo-entity-top">
            <div class="qo-badges">
              <span class="qo-badge">${DOMAIN_ICONS[domain] || "⚙️"} ${escapeHtml(domain)}</span>
              ${liveText ? `<span class="qo-badge" data-live-state="${escapeHtml(ent.origEntityId)}">${escapeHtml(liveText)}</span>` : ""}
              ${ent.isIdentify ? `<span class="qo-badge qo-badge-warn">Identify</span>` : ""}
            </div>
            <div class="qo-badges">${inlineTestBtn}</div>
          </div>

          <div class="qo-entity-grid">
            <div class="qo-field">
              <label class="qo-label">${escapeHtml(t.entityNameLabel)}</label>
              <input class="qo-input" type="text"
                data-field="editor-entity-name" data-idx="${idx}"
                value="${escapeHtml(ent.name)}"
                placeholder="${escapeHtml(draft.isSinglePrimary && !ent.isIdentify ? t.entityNamePlaceholderSingle : t.entityNamePlaceholderMulti)}"
                ${ent.disabled ? "disabled" : ""} />
            </div>
            <div class="qo-field">
              <label class="qo-label">${idReadonly ? "🔒 " : ""}${escapeHtml(t.entityIdLabel)}</label>
              <input class="qo-input" type="text"
                data-field="editor-entity-id" data-idx="${idx}"
                value="${escapeHtml(ent.newEntityId)}"
                ${idReadonly ? "disabled" : ""} />
            </div>
          </div>

          <div class="qo-field">
            <label class="qo-label">${escapeHtml(t.aliasesLabel)}</label>
            <input class="qo-input" type="text"
              data-field="editor-entity-aliases" data-idx="${idx}"
              value="${escapeHtml(ent.aliasesText)}"
              placeholder="${escapeHtml(t.aliasesPlaceholder)}"
              ${ent.disabled ? "disabled" : ""} />
          </div>

          <div class="qo-filter-row">
            ${
              this._exposeApiSupported
                ? `<label class="qo-check-pill">
                    <input type="checkbox" data-field="editor-entity-assist" data-idx="${idx}"
                      ${ent.assistExpose && !effectiveHidden ? "checked" : ""}
                      ${effectiveHidden || ent.disabled ? "disabled" : ""} />
                    <span>${escapeHtml(t.assistExpose)}</span>
                  </label>`
                : ""
            }
            <label class="qo-check-pill">
              <input type="checkbox" data-field="editor-entity-hidden" data-idx="${idx}"
                ${effectiveHidden ? "checked" : ""}
                ${(ent.isIdentify && draft.autoHideIdentify) || ent.disabled ? "disabled" : ""} />
              <span>${escapeHtml(t.hiddenToggle)}</span>
            </label>
          </div>

          ${
            this._labels.length > 0
              ? `<div class="qo-badges">${entityLabelsHtml}</div>`
              : ""
          }
        </div>`;
    };

    const currentList = this._getFilteredDevices();
    const hasNextLight = currentList.some(
      (d) => d.id !== draft.deviceId && this._isDeviceNeedsSetup(d) && this._getDeviceQuickCaps(d.id).lights.length > 0
    );

    return `
      <div class="qo-backdrop">
        <div class="qo-sheet" role="dialog" aria-modal="true">
          <div class="qo-sheet-header">
            <div>
              <h3 class="qo-sheet-title">${escapeHtml(dev.name_by_user || dev.name || dev.id)}</h3>
              <div class="qo-sheet-sub">
                ${escapeHtml([dev.manufacturer, dev.model, this._getDeviceIntegrationLabel(dev)].filter(Boolean).join(" · "))}
              </div>
            </div>
            <div class="qo-badges">
              ${headerQuick.join("")}
              <button class="qo-btn qo-btn-sm" data-action="close-editor" aria-label="Close">✕</button>
            </div>
          </div>

          <div class="qo-sheet-body">
            <!-- Section 1: Area -->
            <div class="qo-section">
              <div class="qo-section-title">
                <span>${escapeHtml(t.editorRoom)}</span>
                <button class="qo-btn qo-btn-sm" data-action="open-area-modal">${escapeHtml(t.newArea)}</button>
              </div>
              <div class="qo-area-grid">
                <button type="button" class="qo-area-pill ${draft.areaId === "" ? "selected" : ""}" data-action="editor-pick-area" data-area-id="">
                  ${escapeHtml(t.unassignedArea)}
                </button>
                ${this._areas
                  .map(
                    (a) =>
                      `<button type="button" class="qo-area-pill ${draft.areaId === a.area_id ? "selected" : ""}" data-action="editor-pick-area" data-area-id="${escapeHtml(a.area_id)}">${escapeHtml(a.name)}</button>`
                  )
                  .join("")}
              </div>
            </div>

            <!-- Section 2: Device Name & Labels -->
            <div class="qo-section">
              <div class="qo-section-title">
                <span>${escapeHtml(t.editorDevice)}</span>
                <button class="qo-btn qo-btn-sm" data-action="open-label-modal">${escapeHtml(t.newLabel)}</button>
              </div>
              <div class="qo-field">
                <label class="qo-label">${escapeHtml(t.deviceNameLabel)}</label>
                <div class="qo-field-row">
                  <input class="qo-input" type="text" data-field="editor-device-name"
                    value="${escapeHtml(draft.nameByUser)}"
                    placeholder="${escapeHtml(t.deviceNamePlaceholder)}" />
                  ${
                    draft.areaId
                      ? `<button type="button" class="qo-btn qo-btn-sm" data-action="editor-prepend-area">${escapeHtml(t.prependAreaBtn)}</button>`
                      : ""
                  }
                </div>
              </div>
              ${
                this._labels.length > 0
                  ? `<div class="qo-field">
                      <label class="qo-label">${escapeHtml(t.deviceLabelsLabel)}</label>
                      <div class="qo-badges">
                        ${this._labels
                          .map((lbl) => {
                            const sel = draft.deviceLabels.has(lbl.label_id);
                            const col = resolveColor(lbl.color);
                            const style = sel ? `background:${col};border-color:${col};` : `border-color:${col}66;`;
                            return `<button type="button" class="qo-label-chip selectable ${sel ? "selected" : ""}" style="${style}" data-action="editor-toggle-device-label" data-label-id="${escapeHtml(lbl.label_id)}">${escapeHtml(lbl.name)}</button>`;
                          })
                          .join("")}
                      </div>
                    </div>`
                  : ""
              }
            </div>

            <!-- Section 3: Entities -->
            <div class="qo-section">
              <div class="qo-section-title">
                <span>${escapeHtml(t.editorEntities)}</span>
                <div class="qo-segmented" title="${escapeHtml(t.strategyLabel)}">
                  <button type="button" class="qo-seg-btn ${draft.strategy === "smart" ? "active" : ""}" data-action="editor-set-strategy" data-strategy="smart">${escapeHtml(t.strategySmart)}</button>
                  <button type="button" class="qo-seg-btn ${draft.strategy === "keep" ? "active" : ""}" data-action="editor-set-strategy" data-strategy="keep">${escapeHtml(t.strategyKeep)}</button>
                  <button type="button" class="qo-seg-btn ${draft.strategy === "manual" ? "active" : ""}" data-action="editor-set-strategy" data-strategy="manual">${escapeHtml(t.strategyManual)}</button>
                </div>
              </div>

              ${
                draft.entityIdLocked
                  ? `<div class="qo-lock-banner">
                      <span>🔒 ${escapeHtml(t.lockedBanner)}</span>
                      <button type="button" class="qo-btn qo-btn-sm qo-btn-warn" data-action="editor-unlock-ids">${escapeHtml(t.unlockBtn)}</button>
                    </div>`
                  : ""
              }

              ${draft.isSinglePrimary ? `<div class="qo-hint">💡 ${escapeHtml(t.singlePrimaryHint)}</div>` : ""}

              ${
                draft.entities.some((e) => e.isIdentify)
                  ? `<label class="qo-check-pill">
                      <input type="checkbox" data-field="editor-auto-hide-identify" ${draft.autoHideIdentify ? "checked" : ""} />
                      <span>${escapeHtml(t.autoHideIdentify)}</span>
                    </label>`
                  : ""
              }

              ${activeEntities.map(renderEntityRow).join("")}

              ${
                disabledEntities.length > 0
                  ? `<button type="button" class="qo-btn qo-btn-sm" data-action="toggle-disabled-entities">
                      ${escapeHtml(this._showDisabledEntities ? t.hideDisabled : t.showDisabled(disabledEntities.length))}
                    </button>
                    ${this._showDisabledEntities ? disabledEntities.map(renderEntityRow).join("") : ""}`
                  : ""
              }
            </div>
          </div>

          <div class="qo-sheet-footer">
            <button type="button" class="qo-btn" data-action="close-editor" ${this._saving ? "disabled" : ""}>
              ${escapeHtml(t.cancel)}
            </button>
            <button type="button" class="qo-btn qo-btn-primary" data-action="save-close" ${this._saving ? "disabled" : ""}>
              ${escapeHtml(this._saving ? t.saving : t.save)}
            </button>
            <button type="button" class="qo-btn qo-btn-success" data-action="save-next" ${this._saving ? "disabled" : ""}>
              ${escapeHtml(t.saveNext)}
            </button>
            ${
              hasNextLight
                ? `<button type="button" class="qo-btn qo-btn-warn" data-action="save-flash-next" ${this._saving ? "disabled" : ""}>
                    ${escapeHtml(t.saveFlashNext)}
                  </button>`
                : ""
            }
          </div>
        </div>
      </div>`;
  }

  _renderAreaModalHtml() {
    if (!this._areaModal) return "";
    const t = this._t;
    return `
      <div class="qo-backdrop">
        <div class="qo-sheet qo-sheet-sm" role="dialog" aria-modal="true">
          <div class="qo-sheet-header">
            <h3 class="qo-sheet-title">${escapeHtml(t.createAreaTitle)}</h3>
            <button class="qo-btn qo-btn-sm" data-action="close-area-modal">✕</button>
          </div>
          <div class="qo-sheet-body">
            <div class="qo-field">
              <label class="qo-label">${escapeHtml(t.areaNameLabel)}</label>
              <input class="qo-input" type="text" data-field="area-name" value="${escapeHtml(this._areaModal.name)}" placeholder="${escapeHtml(t.areaNamePlaceholder)}" />
            </div>
            <div class="qo-field">
              <label class="qo-label">${escapeHtml(t.areaIconLabel)}</label>
              <input class="qo-input" type="text" data-field="area-icon" value="${escapeHtml(this._areaModal.icon)}" placeholder="mdi:sofa" />
            </div>
            <div class="qo-field">
              <label class="qo-label">${escapeHtml(t.areaAliasesLabel)}</label>
              <input class="qo-input" type="text" data-field="area-aliases" value="${escapeHtml(this._areaModal.aliases)}" placeholder="Study, Office" />
            </div>
            ${
              this._labels.length > 0
                ? `<div class="qo-field">
                    <label class="qo-label">${escapeHtml(t.areaLabelsLabel)}</label>
                    <div class="qo-badges">
                      ${this._labels
                        .map((lbl) => {
                          const sel = this._areaModal.labels.has(lbl.label_id);
                          const col = resolveColor(lbl.color);
                          const style = sel ? `background:${col};border-color:${col};` : `border-color:${col}66;`;
                          return `<button type="button" class="qo-label-chip selectable ${sel ? "selected" : ""}" style="${style}" data-action="toggle-area-modal-label" data-label-id="${escapeHtml(lbl.label_id)}">${escapeHtml(lbl.name)}</button>`;
                        })
                        .join("")}
                    </div>
                  </div>`
                : ""
            }
          </div>
          <div class="qo-sheet-footer">
            <button class="qo-btn" data-action="close-area-modal">${escapeHtml(t.cancel)}</button>
            <button class="qo-btn qo-btn-primary" data-action="submit-area">${escapeHtml(t.createBtn)}</button>
          </div>
        </div>
      </div>`;
  }

  _renderLabelModalHtml() {
    if (!this._labelModal) return "";
    const t = this._t;
    return `
      <div class="qo-backdrop">
        <div class="qo-sheet qo-sheet-sm" role="dialog" aria-modal="true">
          <div class="qo-sheet-header">
            <h3 class="qo-sheet-title">${escapeHtml(t.createLabelTitle)}</h3>
            <button class="qo-btn qo-btn-sm" data-action="close-label-modal">✕</button>
          </div>
          <div class="qo-sheet-body">
            <div class="qo-field">
              <label class="qo-label">${escapeHtml(t.labelNameLabel)}</label>
              <input class="qo-input" type="text" data-field="label-name" value="${escapeHtml(this._labelModal.name)}" placeholder="${escapeHtml(t.labelNamePlaceholder)}" />
            </div>
            <div class="qo-field">
              <label class="qo-label">${escapeHtml(t.labelColorLabel)}</label>
              <div class="qo-color-swatches">
                ${LABEL_COLOR_CHOICES.map((c) => {
                  const hex = resolveColor(c);
                  return `<button type="button" class="qo-swatch ${this._labelModal.color === c ? "selected" : ""}" style="background:${hex}" data-action="pick-label-color" data-color="${escapeHtml(c)}" title="${escapeHtml(c)}"></button>`;
                }).join("")}
              </div>
            </div>
            <div class="qo-field">
              <label class="qo-label">${escapeHtml(t.labelIconLabel)}</label>
              <input class="qo-input" type="text" data-field="label-icon" value="${escapeHtml(this._labelModal.icon)}" placeholder="mdi:tag" />
            </div>
            <div class="qo-field">
              <label class="qo-label">${escapeHtml(t.labelDescLabel)}</label>
              <input class="qo-input" type="text" data-field="label-desc" value="${escapeHtml(this._labelModal.description)}" />
            </div>
          </div>
          <div class="qo-sheet-footer">
            <button class="qo-btn" data-action="close-label-modal">${escapeHtml(t.cancel)}</button>
            <button class="qo-btn qo-btn-primary" data-action="submit-label">${escapeHtml(t.createBtn)}</button>
          </div>
        </div>
      </div>`;
  }

  _renderExportModalHtml() {
    if (!this._exportModal) return "";
    const t = this._t;
    const scope = this._exportModal.scope;
    const yamlText = this._generateDevicesYaml(scope);
    return `
      <div class="qo-backdrop">
        <div class="qo-sheet" role="dialog" aria-modal="true">
          <div class="qo-sheet-header">
            <h3 class="qo-sheet-title">${escapeHtml(t.exportTitle)}</h3>
            <button class="qo-btn qo-btn-sm" data-action="close-export">✕</button>
          </div>
          <div class="qo-sheet-body">
            <div class="qo-tabs">
              <button class="qo-tab ${scope === "visible" ? "active" : ""}" data-action="set-export-scope" data-scope="visible">${escapeHtml(t.exportScopeAll)}</button>
              <button class="qo-tab ${scope === "done" ? "active" : ""}" data-action="set-export-scope" data-scope="done">${escapeHtml(t.exportScopeDone)}</button>
            </div>
            <pre class="qo-pre">${escapeHtml(yamlText)}</pre>
          </div>
          <div class="qo-sheet-footer">
            <button class="qo-btn" data-action="close-export">${escapeHtml(t.cancel)}</button>
            <button class="qo-btn qo-btn-primary" data-action="copy-yaml">${escapeHtml(t.copyYaml)}</button>
            <button class="qo-btn qo-btn-success" data-action="download-yaml">${escapeHtml(t.downloadYaml)}</button>
          </div>
        </div>
      </div>`;
  }

  _renderConfirmModalHtml() {
    if (!this._confirmDialog) return "";
    const c = this._confirmDialog;
    return `
      <div class="qo-backdrop">
        <div class="qo-sheet qo-sheet-sm" role="dialog" aria-modal="true">
          <div class="qo-sheet-header">
            <h3 class="qo-sheet-title">${escapeHtml(c.title)}</h3>
          </div>
          <div class="qo-sheet-body" style="white-space:pre-line;font-size:14px;line-height:1.55;">
            ${escapeHtml(c.body)}
          </div>
          <div class="qo-sheet-footer">
            <button class="qo-btn" data-action="confirm-cancel">${escapeHtml(this._t.cancel)}</button>
            <button class="qo-btn ${c.danger ? "qo-btn-danger" : "qo-btn-primary"}" data-action="confirm-ok">${escapeHtml(c.okLabel)}</button>
          </div>
        </div>
      </div>`;
  }

  _render() {
    if (!this.shadowRoot) return;
    const t = this._t;
    const scoped = this._getScopedDevices();
    const needsCount = scoped.filter((d) => this._isDeviceNeedsSetup(d)).length;
    const doneCount = scoped.length - needsCount;
    const pct = scoped.length > 0 ? Math.round((doneCount / scoped.length) * 100) : 0;
    const filtered = this._getFilteredDevices();

    // Build integration dropdown options from scoped devices
    const integrationCounts = new Map();
    const integrationLabels = new Map();
    const modelCounts = new Map();
    for (const d of scoped) {
      const ik = this._getDeviceIntegrationKey(d);
      integrationCounts.set(ik, (integrationCounts.get(ik) || 0) + 1);
      if (!integrationLabels.has(ik)) integrationLabels.set(ik, this._getDeviceIntegrationLabel(d));

      const mk = (d.model || "").trim() || "__UNKNOWN__";
      modelCounts.set(mk, (modelCounts.get(mk) || 0) + 1);
    }

    const panelTitle = this._panel?.config?.sidebar_title || t.appTitle;

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="qo-shell">
        <header class="qo-header">
          <div class="qo-header-left">
            ${this._narrow ? `<button class="qo-menu-btn" data-action="toggle-menu" aria-label="Menu">☰</button>` : ""}
            <div class="qo-title-wrap">
              <div class="qo-title-row">
                <h1 class="qo-title">⚡ ${escapeHtml(panelTitle)}</h1>
                <span class="qo-ver">v${PANEL_VERSION}</span>
              </div>
              <div class="qo-subtitle">${escapeHtml(t.subtitle)}</div>
            </div>
          </div>
          <div class="qo-header-actions">
            <button class="qo-btn ${this._liveEnabled ? "qo-btn-live-on" : ""}" data-action="toggle-live">
              ${this._liveEnabled ? `<span class="qo-pulse"></span>` : "📡"}
              ${escapeHtml(this._liveEnabled ? t.liveListening : t.liveListen)}
            </button>
            <button class="qo-btn" data-action="open-area-modal">${escapeHtml(t.newArea)}</button>
            <button class="qo-btn" data-action="open-label-modal">${escapeHtml(t.newLabel)}</button>
            <button class="qo-btn" data-action="open-export">⬇ ${escapeHtml(t.exportYaml)}</button>
            <button class="qo-btn" data-action="refresh" title="${escapeHtml(t.refresh)}">↻</button>
            <button class="qo-btn" data-action="toggle-lang">${this._lang === "en" ? "中文" : "EN"}</button>
          </div>
        </header>

        <main class="qo-main">
          ${
            this._activeTests.size > 0
              ? `<div class="qo-flash-banner">
                  <span>⚡ ${escapeHtml(t.activeFlashBanner(this._activeTests.size))}</span>
                  <button class="qo-btn qo-btn-sm qo-btn-warn" data-action="restore-all">${escapeHtml(t.restoreAll)}</button>
                </div>`
              : ""
          }

          <section class="qo-progress-card">
            <div class="qo-progress-row">
              <span>${escapeHtml(t.progressText(doneCount, scoped.length, needsCount))}</span>
              <span>${pct}%</span>
            </div>
            <div class="qo-progress-bar">
              <div class="qo-progress-fill" style="width:${pct}%"></div>
            </div>
          </section>

          ${
            this._liveEnabled
              ? `<section class="qo-live-panel">
                  <div class="qo-live-header">
                    <span>📡 ${escapeHtml(t.liveHint)}</span>
                    ${this._liveEvents.length > 0 ? `<button class="qo-btn qo-btn-sm" data-action="clear-live">${escapeHtml(t.clearLive)}</button>` : ""}
                  </div>
                  <div class="qo-live-list">${this._renderLiveItemsHtml()}</div>
                </section>`
              : ""
          }

          <section class="qo-filters">
            <div class="qo-tabs">
              <button class="qo-tab ${this._tab === "needs" ? "active" : ""}" data-action="set-tab" data-tab="needs">
                ${escapeHtml(t.tabNeeds)} (${needsCount})
              </button>
              <button class="qo-tab ${this._tab === "done" ? "active" : ""}" data-action="set-tab" data-tab="done">
                ${escapeHtml(t.tabDone)} (${doneCount})
              </button>
              <button class="qo-tab ${this._tab === "all" ? "active" : ""}" data-action="set-tab" data-tab="all">
                ${escapeHtml(t.tabAll)} (${scoped.length})
              </button>
            </div>
            <div class="qo-filter-row">
              <input class="qo-input qo-search" type="search" data-field="search"
                value="${escapeHtml(this._search)}"
                placeholder="🔍 ${escapeHtml(t.searchPlaceholder)}" />

              <select class="qo-select" data-field="integration-filter">
                <option value="">${escapeHtml(t.allIntegrations)}</option>
                ${Array.from(integrationCounts.entries())
                  .sort((a, b) => b[1] - a[1])
                  .map(
                    ([key, cnt]) =>
                      `<option value="${escapeHtml(key)}" ${this._integrationFilter === key ? "selected" : ""}>${escapeHtml(integrationLabels.get(key))} (${cnt})</option>`
                  )
                  .join("")}
              </select>

              <select class="qo-select" data-field="model-filter">
                <option value="">${escapeHtml(t.allModels)}</option>
                ${Array.from(modelCounts.entries())
                  .sort((a, b) => b[1] - a[1])
                  .map(
                    ([key, cnt]) =>
                      `<option value="${escapeHtml(key)}" ${this._modelFilter === key ? "selected" : ""}>${escapeHtml(key === "__UNKNOWN__" ? t.unknownModel : key)} (${cnt})</option>`
                  )
                  .join("")}
              </select>

              <label class="qo-check-pill">
                <input type="checkbox" data-field="group-by-model" ${this._groupByModel ? "checked" : ""} />
                <span>${escapeHtml(t.groupByModel)}</span>
              </label>

              <label class="qo-check-pill">
                <input type="checkbox" data-field="hide-virtual" ${this._hideVirtual ? "checked" : ""} />
                <span>${escapeHtml(t.hideVirtual)}</span>
              </label>
            </div>
          </section>

          <section id="qo-device-list">
            ${
              this._loading
                ? `<div class="qo-empty">${escapeHtml(t.loading)}</div>`
                : this._loadError
                ? `<div class="qo-empty">⚠️ ${escapeHtml(t.loadError)}: ${escapeHtml(this._loadError)}</div>`
                : this._renderDevicesSectionHtml(filtered)
            }
          </section>
        </main>
      </div>

      ${this._renderEditorModalHtml()}
      ${this._renderAreaModalHtml()}
      ${this._renderLabelModalHtml()}
      ${this._renderExportModalHtml()}
      ${this._renderConfirmModalHtml()}
      <div class="qo-toast-wrap"></div>
    `;

    this._renderToasts();
  }
}

if (!customElements.get("quick-onboard-panel")) {
  customElements.define("quick-onboard-panel", QuickOnboardPanel);
}
