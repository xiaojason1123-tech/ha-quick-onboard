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
  red: "#dc2626",
  pink: "#db2777",
  purple: "#7c3aed",
  "deep-purple": "#6d28d9",
  indigo: "#4f46e5",
  blue: "#2563eb",
  "light-blue": "#0284c7",
  cyan: "#0891b2",
  teal: "#0d9488",
  green: "#16a34a",
  "light-green": "#65a30d",
  lime: "#84cc16",
  yellow: "#ca8a04",
  amber: "#d97706",
  orange: "#ea580c",
  "deep-orange": "#e11d48",
  brown: "#78716c",
  grey: "#64748b",
  "blue-grey": "#475569",
  primary: "var(--primary-color, #0284c7)",
  accent: "var(--accent-color, #d97706)",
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

// Crisp inline monochrome SVG icon set (16px viewBox)
const ICONS = {
  menu: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>`,
  bolt: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/></svg>`,
  radio: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.48M7.76 16.24a6 6 0 0 1 0-8.48M19.07 4.93a10 10 0 0 1 0 14.14M4.93 19.07a10 10 0 0 1 0-14.14"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`,
  download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>`,
  refresh: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/></svg>`,
  search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
  sliders: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M2 14h4M10 8h4M18 16h4"/></svg>`,
  edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
  cover: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M12 10v10"/></svg>`,
  warn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/><path d="M12 9v4M12 17h.01"/></svg>`,
  shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
  unlock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>`,
  mic: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 19v3M8 22h8"/></svg>`,
  eyeOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.7 21.7 0 0 1-2.16 3.19M1 1l22 22"/></svg>`,
  copy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
  close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
  room: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>`,
  tag: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7" cy="7" r="1.5"/></svg>`,
};

function icon(name, cls = "qo-ic") {
  return `<span class="${cls}" aria-hidden="true">${ICONS[name] || ""}</span>`;
}

// General-purpose bilingual smart-home term dictionary for clean ASCII entity_id suggestions.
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

const DOMAIN_NAMES = {
  zh: {
    light: "灯具",
    switch: "开关",
    cover: "窗帘",
    climate: "温控",
    fan: "风扇",
    button: "按键",
    event: "事件",
    sensor: "传感",
    binary_sensor: "二元传感",
    lock: "门锁",
    vacuum: "扫地机",
    media_player: "影音",
    camera: "摄像",
    alarm_control_panel: "安防",
    number: "数值",
    select: "选项",
  },
  en: {
    light: "Light",
    switch: "Switch",
    cover: "Cover",
    climate: "Climate",
    fan: "Fan",
    button: "Button",
    event: "Event",
    sensor: "Sensor",
    binary_sensor: "Binary",
    lock: "Lock",
    vacuum: "Vacuum",
    media_player: "Media",
    camera: "Camera",
    alarm_control_panel: "Alarm",
    number: "Number",
    select: "Select",
  },
};

const I18N = {
  zh: {
    appTitle: "设备快录",
    liveListen: "实时监听",
    liveListening: "监听中",
    liveHint: "实时监听已开启 — 按无线开关、翻魔方或触发传感器将立即置顶",
    editNow: "去编辑",
    clearLive: "清空",
    newArea: "新建房间",
    newLabel: "新建标签",
    exportYaml: "导出",
    refresh: "刷新",
    progressShort: (done, total) => `${done} / ${total}`,
    progressLabel: (done, total, todo) => `已整理 ${done} / ${total}，剩余 ${todo} 台`,
    activeFlashBanner: (n) => `正在试探 ${n} 个实体，稍后自动复原`,
    restoreAll: "立即复原",
    tabNeeds: "待整理",
    tabDone: "已整理",
    tabAll: "全部",
    searchPlaceholder: "搜索设备、型号、房间或实体 ID",
    filtersBtn: "筛选",
    allIntegrations: "全部集成 / 网关",
    allModels: "全部型号",
    groupByModel: "按型号分组",
    hideVirtual: "隐藏虚拟设备",
    unassignedArea: "未分房",
    edit: "编辑",
    flashLight: (s) => `亮 ${s}s`,
    flashing: "复原",
    jogCover: "微动",
    identify: "识别",
    testSwitch: "试切 2s",
    noDevices: "当前筛选条件下没有设备",
    loading: "正在读取 Home Assistant 注册表…",
    loadError: "读取注册表失败",
    editorRoom: "归属房间",
    editorDevice: "设备信息",
    deviceNameLabel: "设备名称",
    deviceNamePlaceholder: "例如：书房吊柜灯带 / 客厅射灯1",
    prependAreaBtn: "加房间前缀",
    deviceLabelsLabel: "设备标签",
    editorEntities: "实体配置",
    strategySmart: "智能英文",
    strategyKeep: "保留原 ID",
    strategyManual: "手动",
    lockedBanner: "已整理设备：为防自动化和仪表盘断链，entity_id 已默认锁定",
    unlockBtn: "解锁修改",
    autoHideIdentify: "保存时自动隐藏 Identify 识别按钮",
    singlePrimaryHint: "单功能主实体：名称留空即可继承设备名，避免重复后缀",
    entityNameLabel: "实体名称",
    entityNamePlaceholderSingle: "留空 = 继承设备名",
    entityNamePlaceholderMulti: "简洁角色名，如：照明 / 暖风 / 左键",
    entityIdLabel: "entity_id",
    aliasesLabel: "口语别名（逗号分隔）",
    aliasesPlaceholder: "如：书房灯带, 吊柜灯带",
    assistExpose: "Assist 语音/AI",
    hiddenToggle: "隐藏实体",
    alwaysOnGuard: "常供电保护",
    alwaysOnApplied: "已设为常供电保护：隐藏 + 关闭 Assist + 自动打标",
    alwaysOnNoLabel: "已隐藏并关闭 Assist（尚未建「常供电」标签，可点击新建标签补充）",
    showDisabled: (n) => `查看已停用实体 (${n})`,
    hideDisabled: "收起已停用实体",
    cancel: "取消",
    save: "保存",
    saveNext: "保存并下一台",
    saveFlashNext: "保存并闪下一盏",
    saving: "保存中…",
    savedToast: "已保存到 Home Assistant",
    saveErrorToast: "保存失败",
    noNextDevice: "当前列表已全部整理完毕",
    noNextLight: "当前列表已无下一盏待整理灯具",
    confirmSwitchTitle: "开关断电安全确认",
    confirmSwitchBody: (name, eid) =>
      `即将临时翻转「${name}」（${eid}）并在 2 秒后自动复原。\n\n请确认该回路未连接路由器、NAS、网关或常供电智能灯，避免误断电。`,
    confirmSwitchOk: "确认安全，试切 2 秒",
    confirmUnlockTitle: "解锁修改 entity_id？",
    confirmUnlockBody:
      "该设备此前已完成整理。修改 entity_id 不会自动同步更新现有自动化、脚本或仪表盘引用。\n\n确定解锁修改吗？",
    confirmUnlockOk: "确认解锁",
    createAreaTitle: "新建房间",
    areaNameLabel: "房间名称 *",
    areaNamePlaceholder: "例如：书房 / Living Room",
    areaIconLabel: "MDI 图标（可选）",
    areaAliasesLabel: "口语别名（逗号分隔，可选）",
    areaLabelsLabel: "区域标签（可选）",
    createBtn: "创建",
    areaCreated: "房间已创建",
    createLabelTitle: "新建标签",
    labelNameLabel: "标签名称 *",
    labelNamePlaceholder: "例如：常供电勿关 / 离家必关",
    labelColorLabel: "标签颜色",
    labelIconLabel: "MDI 图标（可选）",
    labelDescLabel: "备注说明（可选）",
    labelCreated: "标签已创建",
    exportTitle: "导出 devices.yaml",
    exportScopeAll: "当前可见设备",
    exportScopeDone: "仅已整理设备",
    copyYaml: "复制 YAML",
    downloadYaml: "下载文件",
    copiedToast: "已复制到剪贴板",
    copyFailedToast: "复制失败，请手动选择复制",
    identifySent: "已发送 Identify 识别信号",
    coverJogged: "窗帘已微动，4 秒后自动复原",
    coverOpenStop: "位置未知：已短动 2.5 秒并停止",
    lightFlashing: (s) => `已点亮/闪烁，${s} 秒后复原`,
    lightRestored: "已复原设备状态",
    switchTested: "已安全试切，2 秒后复原",
    unknownModel: "未标注型号",
    unknownIntegration: "其他集成",
    requiredField: "请填写必填项",
  },
  en: {
    appTitle: "Quick Onboard",
    liveListen: "Live Catch",
    liveListening: "Listening",
    liveHint: "Live Catch active — press a wireless button, flip a cube, or trigger a sensor to pin it here",
    editNow: "Edit",
    clearLive: "Clear",
    newArea: "New Area",
    newLabel: "New Label",
    exportYaml: "Export",
    refresh: "Refresh",
    progressShort: (done, total) => `${done} / ${total}`,
    progressLabel: (done, total, todo) => `${done} of ${total} organized · ${todo} remaining`,
    activeFlashBanner: (n) => `Testing ${n} entity(ies) — auto-restoring shortly`,
    restoreAll: "Restore All",
    tabNeeds: "Needs Setup",
    tabDone: "Organized",
    tabAll: "All",
    searchPlaceholder: "Search device, model, area, or entity_id",
    filtersBtn: "Filters",
    allIntegrations: "All Integrations / Hubs",
    allModels: "All Models",
    groupByModel: "Group by Model",
    hideVirtual: "Hide virtual",
    unassignedArea: "No Area",
    edit: "Edit",
    flashLight: (s) => `Flash ${s}s`,
    flashing: "Restore",
    jogCover: "Jog",
    identify: "Identify",
    testSwitch: "Test 2s",
    noDevices: "No devices match your filters",
    loading: "Loading Home Assistant registries…",
    loadError: "Failed to load registries",
    editorRoom: "Area",
    editorDevice: "Device",
    deviceNameLabel: "Device Name",
    deviceNamePlaceholder: "e.g., Study Cabinet Strip / Living Room Spot 1",
    prependAreaBtn: "Prefix Area",
    deviceLabelsLabel: "Device Labels",
    editorEntities: "Entities",
    strategySmart: "Smart Slug",
    strategyKeep: "Keep ID",
    strategyManual: "Manual",
    lockedBanner: "Organized device: entity_id locked to prevent breaking automations or dashboards",
    unlockBtn: "Unlock",
    autoHideIdentify: "Auto-hide Identify button(s) on save",
    singlePrimaryHint: "Single primary entity: leave name blank to inherit device name cleanly",
    entityNameLabel: "Entity Name",
    entityNamePlaceholderSingle: "Blank = inherit device name",
    entityNamePlaceholderMulti: "Short role, e.g., Light / Heater / Left",
    entityIdLabel: "entity_id",
    aliasesLabel: "Voice Aliases (comma-separated)",
    aliasesPlaceholder: "e.g., Study Strip, Desk Light",
    assistExpose: "Assist Voice/AI",
    hiddenToggle: "Hidden",
    alwaysOnGuard: "Always-On Guard",
    alwaysOnApplied: "Applied: Hidden + Assist OFF + protection label matched",
    alwaysOnNoLabel: "Hidden & Assist OFF (create an 'Always-On' label anytime via New Label)",
    showDisabled: (n) => `Show disabled entities (${n})`,
    hideDisabled: "Hide disabled entities",
    cancel: "Cancel",
    save: "Save",
    saveNext: "Save & Next",
    saveFlashNext: "Save & Flash Next",
    saving: "Saving…",
    savedToast: "Saved to Home Assistant",
    saveErrorToast: "Save failed",
    noNextDevice: "All devices in current list are organized",
    noNextLight: "No more unorganized lights in current list",
    confirmSwitchTitle: "Power Cut Safety Check",
    confirmSwitchBody: (name, eid) =>
      `About to toggle "${name}" (${eid}) and restore it after 2 seconds.\n\nConfirm this circuit is NOT powering a router, NAS, hub, or smart light.`,
    confirmSwitchOk: "Confirmed Safe, Test 2s",
    confirmUnlockTitle: "Unlock entity_id?",
    confirmUnlockBody:
      "This device is already organized. Renaming an entity_id will NOT automatically update existing automations, scripts, or dashboards.\n\nUnlock editing anyway?",
    confirmUnlockOk: "Unlock Anyway",
    createAreaTitle: "New Area",
    areaNameLabel: "Area Name *",
    areaNamePlaceholder: "e.g., Study / Living Room",
    areaIconLabel: "MDI Icon (optional)",
    areaAliasesLabel: "Aliases (comma-separated, optional)",
    areaLabelsLabel: "Area Labels (optional)",
    createBtn: "Create",
    areaCreated: "Area created",
    createLabelTitle: "New Label",
    labelNameLabel: "Label Name *",
    labelNamePlaceholder: "e.g., Always-On Guard / Away Off",
    labelColorLabel: "Color",
    labelIconLabel: "MDI Icon (optional)",
    labelDescLabel: "Description (optional)",
    labelCreated: "Label created",
    exportTitle: "Export devices.yaml",
    exportScopeAll: "Current visible",
    exportScopeDone: "Organized only",
    copyYaml: "Copy YAML",
    downloadYaml: "Download",
    copiedToast: "Copied to clipboard",
    copyFailedToast: "Copy failed — please copy manually",
    identifySent: "Identify signal sent",
    coverJogged: "Cover jogged — restoring in 4s",
    coverOpenStop: "Position unknown: nudged 2.5s and stopped",
    lightFlashing: (s) => `Flashing light — auto-restoring in ${s}s`,
    lightRestored: "Restored original state",
    switchTested: "Switch toggled — restoring in 2s",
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
  if (!color) return "#64748b";
  if (color.startsWith("#") || color.startsWith("rgb") || color.startsWith("var(")) {
    return color;
  }
  return HA_COLOR_MAP[color] || "#64748b";
}

function isIdentifyEntity(entity) {
  if (!entity) return false;
  if (getDomain(entity.entity_id) !== "button") return false;
  const raw = `${entity.entity_id} ${entity.original_name || ""} ${entity.name || ""}`;
  return /identify/i.test(raw);
}

function isPrimaryControllable(entity) {
  if (!entity || entity.disabled_by || isIdentifyEntity(entity)) return false;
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
  ].includes(getDomain(entity.entity_id));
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
    if (s.includes(cn)) s = s.split(cn).join(` ${en} `);
  }
  s = s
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
  const areaSlug = transliterateToSlug(areaName);
  const devSlug = transliterateToSlug(deviceName);
  const sufSlug = transliterateToSlug(suffixName);

  const tokens = [];
  const pushTokens = (slug) => {
    if (!slug) return;
    for (const part of slug.split("_").filter(Boolean)) {
      if (tokens[tokens.length - 1] !== part) tokens.push(part);
    }
  };

  if (areaSlug && (!devSlug || !devSlug.startsWith(areaSlug))) pushTokens(areaSlug);
  pushTokens(devSlug);

  if (!isSinglePrimary) {
    if (sufSlug) {
      pushTokens(sufSlug);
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
        else if (domain === "button" && isIdentifyEntity(entity)) pushTokens("identify");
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
  background: var(--primary-background-color, #f4f6f9);
  color: var(--primary-text-color, #111827);
  font-family: var(--paper-font-body1_-_font-family, -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Segoe UI", Roboto, sans-serif);
  -webkit-font-smoothing: antialiased;
  box-sizing: border-box;

  --qo-bg: var(--primary-background-color, #f4f6f9);
  --qo-surface: var(--card-background-color, #ffffff);
  --qo-surface-subtle: rgba(127, 137, 154, 0.08);
  --qo-surface-hover: rgba(127, 137, 154, 0.13);
  --qo-border: var(--divider-color, rgba(15, 23, 42, 0.08));
  --qo-primary: var(--primary-color, #0284c7);
  --qo-primary-soft: rgba(2, 132, 199, 0.12);
  --qo-text: var(--primary-text-color, #111827);
  --qo-muted: var(--secondary-text-color, #64748b);
  --qo-success: var(--success-color, #16a34a);
  --qo-success-soft: rgba(22, 163, 74, 0.12);
  --qo-warning: var(--warning-color, #d97706);
  --qo-warning-soft: rgba(217, 119, 6, 0.13);
  --qo-error: var(--error-color, #dc2626);
  --qo-shadow: 0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 12px rgba(15, 23, 42, 0.03);
  --qo-shadow-lg: 0 20px 50px rgba(0, 0, 0, 0.24);
  --qo-radius: 14px;
}

*, *::before, *::after { box-sizing: border-box; }

.qo-ic {
  width: 15px;
  height: 15px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.qo-ic svg { width: 100%; height: 100%; }

.qo-shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

/* ---- Clean Top App Bar ---- */
.qo-header {
  position: sticky;
  top: 0;
  z-index: 20;
  background: var(--app-header-background-color, var(--qo-surface));
  color: var(--app-header-text-color, var(--qo-text));
  border-bottom: 1px solid var(--qo-border);
  backdrop-filter: blur(12px);
}

.qo-header-inner {
  max-width: 1120px;
  margin: 0 auto;
  padding: 10px 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.qo-header-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.qo-brand-icon {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: var(--qo-primary-soft);
  color: var(--qo-primary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.qo-brand-icon .qo-ic { width: 17px; height: 17px; }

.qo-title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.01em;
  white-space: nowrap;
}

.qo-header-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

/* ---- Buttons (Clear Visual Hierarchy: Ghost / Tonal / Primary / Warn) ---- */
.qo-btn {
  min-height: 36px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid transparent;
  background: var(--qo-surface-subtle);
  color: var(--qo-text);
  font-size: 13px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: background 0.15s ease, color 0.15s ease, transform 0.08s ease, border-color 0.15s ease;
  white-space: nowrap;
}

.qo-btn:hover:not(:disabled) { background: var(--qo-surface-hover); }
.qo-btn:active:not(:disabled) { transform: scale(0.98); }
.qo-btn:disabled { opacity: 0.45; cursor: not-allowed; }

.qo-btn-ghost {
  background: transparent;
  color: var(--qo-muted);
}
.qo-btn-ghost:hover:not(:disabled) {
  background: var(--qo-surface-subtle);
  color: var(--qo-text);
}

.qo-btn-icon {
  width: 36px;
  padding: 0;
}

.qo-btn-primary {
  background: var(--qo-primary);
  color: #ffffff;
}
.qo-btn-primary:hover:not(:disabled) { filter: brightness(1.06); background: var(--qo-primary); }

.qo-btn-tonal {
  background: var(--qo-primary-soft);
  color: var(--qo-primary);
}
.qo-btn-tonal:hover:not(:disabled) { filter: brightness(0.96); background: var(--qo-primary-soft); }

.qo-btn-success {
  background: var(--qo-success-soft);
  color: var(--qo-success);
}
.qo-btn-success:hover:not(:disabled) { background: rgba(22, 163, 74, 0.2); }

.qo-btn-warn {
  background: var(--qo-warning-soft);
  color: var(--qo-warning);
}
.qo-btn-warn:hover:not(:disabled) { background: rgba(217, 119, 6, 0.2); }

.qo-btn-danger {
  background: var(--qo-error);
  color: #ffffff;
}
.qo-btn-danger:hover:not(:disabled) { filter: brightness(1.06); background: var(--qo-error); }

.qo-btn-live-on {
  background: var(--qo-success-soft);
  color: var(--qo-success);
}

.qo-btn-sm {
  min-height: 32px;
  padding: 0 10px;
  font-size: 12.5px;
  border-radius: 8px;
}

.qo-pulse {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--qo-success);
  animation: qoPulse 1.5s infinite;
}
@keyframes qoPulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.35; transform: scale(1.4); }
}

/* ---- Main Workspace ---- */
.qo-main {
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
  padding: 18px 18px 56px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* ---- Slim Banners (Active Flash / Live Catch) ---- */
.qo-banner {
  border-radius: var(--qo-radius);
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.qo-banner-warn {
  background: var(--qo-warning-soft);
  color: var(--qo-warning);
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  font-size: 13px;
  font-weight: 600;
}

.qo-banner-live {
  background: var(--qo-success-soft);
  color: var(--qo-success);
}

.qo-live-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 13px;
  font-weight: 600;
}

.qo-live-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.qo-live-item {
  background: var(--qo-surface);
  color: var(--qo-text);
  border-radius: 10px;
  padding: 10px 14px;
  box-shadow: var(--qo-shadow);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.qo-live-name {
  font-size: 14px;
  font-weight: 600;
}

.qo-live-sub {
  font-size: 12px;
  color: var(--qo-muted);
  margin-top: 2px;
}

/* ---- Unified Overview & Control Bar ---- */
.qo-controls {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.qo-overview-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}

.qo-tabs {
  display: inline-flex;
  padding: 3px;
  border-radius: 12px;
  background: var(--qo-surface-subtle);
  gap: 2px;
}

.qo-tab {
  min-height: 34px;
  padding: 0 14px;
  border-radius: 9px;
  border: none;
  background: transparent;
  color: var(--qo-muted);
  font-size: 13px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: background 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}

.qo-tab.active {
  background: var(--qo-surface);
  color: var(--qo-text);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.qo-tab-num {
  font-size: 11.5px;
  font-weight: 600;
  opacity: 0.7;
}

.qo-progress-inline {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 220px;
  flex: 0 1 320px;
}

.qo-progress-text {
  font-size: 12.5px;
  color: var(--qo-muted);
  white-space: nowrap;
}

.qo-progress-track {
  flex: 1;
  height: 6px;
  border-radius: 999px;
  background: var(--qo-surface-subtle);
  overflow: hidden;
  min-width: 80px;
}

.qo-progress-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--qo-primary);
  transition: width 0.3s ease;
}

.qo-toolbar-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.qo-search-wrap {
  position: relative;
  flex: 1 1 240px;
  min-width: 180px;
}

.qo-search-wrap .qo-ic {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--qo-muted);
  pointer-events: none;
}

.qo-input, .qo-select {
  min-height: 40px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid var(--qo-border);
  background: var(--qo-surface);
  color: var(--qo-text);
  font-size: 14px;
  font-family: inherit;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.qo-search-input {
  width: 100%;
  padding-left: 36px;
}

.qo-input:focus, .qo-select:focus {
  outline: none;
  border-color: var(--qo-primary);
  box-shadow: 0 0 0 3px var(--qo-primary-soft);
}

.qo-input:disabled {
  opacity: 0.6;
  background: var(--qo-surface-subtle);
  cursor: not-allowed;
}

.qo-select {
  max-width: 220px;
  cursor: pointer;
}

.qo-filter-extras {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

/* ---- Sleek iOS/HA Toggle Switch ---- */
.qo-switch-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--qo-text);
  cursor: pointer;
  user-select: none;
  min-height: 34px;
}

.qo-switch-label.muted { color: var(--qo-muted); font-size: 12.5px; }

.qo-switch {
  position: relative;
  width: 36px;
  height: 20px;
  flex-shrink: 0;
}

.qo-switch input {
  opacity: 0;
  width: 0;
  height: 0;
  position: absolute;
}

.qo-switch-track {
  position: absolute;
  inset: 0;
  border-radius: 999px;
  background: rgba(127, 137, 154, 0.34);
  transition: background 0.18s ease;
}

.qo-switch-track::after {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.22);
  transition: transform 0.18s ease;
}

.qo-switch input:checked + .qo-switch-track {
  background: var(--qo-primary);
}

.qo-switch input:checked + .qo-switch-track::after {
  transform: translateX(16px);
}

.qo-switch input:disabled + .qo-switch-track {
  opacity: 0.45;
  cursor: not-allowed;
}

/* ---- Device Grid & Minimalist Cards ---- */
.qo-group-title {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--qo-muted);
  letter-spacing: 0.02em;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 2px 4px;
  margin-top: 6px;
}

.qo-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
  gap: 12px;
}

.qo-card {
  background: var(--qo-surface);
  border: 1px solid var(--qo-border);
  border-radius: var(--qo-radius);
  padding: 15px 16px;
  box-shadow: var(--qo-shadow);
  display: flex;
  flex-direction: column;
  gap: 10px;
  transition: transform 0.12s ease, box-shadow 0.15s ease, border-color 0.15s ease;
}

.qo-card:hover {
  border-color: rgba(2, 132, 199, 0.32);
  box-shadow: 0 4px 16px rgba(15, 23, 42, 0.07);
}

.qo-card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  cursor: pointer;
}

.qo-card-title-group {
  min-width: 0;
  flex: 1;
}

.qo-card-name {
  font-size: 15.5px;
  font-weight: 650;
  line-height: 1.35;
  color: var(--qo-text);
  display: flex;
  align-items: center;
  gap: 8px;
  word-break: break-word;
}

.qo-status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}
.qo-status-dot.todo { background: var(--qo-warning); }
.qo-status-dot.done { background: var(--qo-success); }

.qo-card-meta {
  margin-top: 4px;
  font-size: 12.5px;
  color: var(--qo-muted);
  line-height: 1.4;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.qo-area-tag {
  flex-shrink: 0;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  background: var(--qo-primary-soft);
  color: var(--qo-primary);
}

.qo-area-tag.empty {
  background: var(--qo-surface-subtle);
  color: var(--qo-muted);
  font-weight: 500;
}

.qo-tags-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.qo-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 550;
  background: var(--qo-surface-subtle);
  color: var(--qo-text);
  border: 1px solid transparent;
}

.qo-tag-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

.qo-tag-btn {
  min-height: 32px;
  padding: 0 11px;
  font-size: 12.5px;
  cursor: pointer;
  background: var(--qo-surface);
  border: 1px solid var(--qo-border);
  color: var(--qo-text);
  font-family: inherit;
  transition: all 0.14s ease;
}

.qo-tag-btn:hover { border-color: var(--qo-primary); }
.qo-tag-btn.selected {
  color: #ffffff;
  border-color: transparent;
}
.qo-tag-btn.selected .qo-tag-dot { background: #ffffff !important; }

.qo-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: auto;
  padding-top: 8px;
  border-top: 1px solid var(--qo-border);
}

.qo-card-quick {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

/* ---- Modal & Focused Editor Sheet ---- */
.qo-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  background: rgba(15, 23, 42, 0.48);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.qo-sheet {
  width: 100%;
  max-width: 780px;
  max-height: 90vh;
  background: var(--qo-surface);
  border-radius: 18px;
  box-shadow: var(--qo-shadow-lg);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.qo-sheet-sm { max-width: 440px; }

.qo-sheet-header {
  padding: 16px 20px;
  border-bottom: 1px solid var(--qo-border);
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.qo-sheet-title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
  line-height: 1.3;
}

.qo-sheet-sub {
  margin-top: 3px;
  font-size: 12.5px;
  color: var(--qo-muted);
}

.qo-sheet-body {
  padding: 18px 20px;
  overflow-y: auto;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.qo-sheet-footer {
  padding: 14px 20px;
  border-top: 1px solid var(--qo-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.qo-footer-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-left: auto;
}

.qo-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.qo-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.qo-section-title {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--qo-muted);
  letter-spacing: 0.03em;
  text-transform: uppercase;
}

.qo-area-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.qo-area-pill {
  min-height: 36px;
  padding: 0 13px;
  border-radius: 10px;
  border: 1px solid var(--qo-border);
  background: var(--qo-surface);
  color: var(--qo-text);
  font-size: 13.5px;
  font-weight: 550;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.14s ease;
}

.qo-area-pill:hover { border-color: var(--qo-primary); }
.qo-area-pill.selected {
  background: var(--qo-primary);
  border-color: var(--qo-primary);
  color: #ffffff;
}

.qo-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.qo-field-row {
  display: flex;
  gap: 8px;
  align-items: center;
}
.qo-field-row .qo-input { flex: 1; min-width: 0; }

.qo-label {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--qo-muted);
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.qo-segmented {
  display: inline-flex;
  padding: 2px;
  border-radius: 9px;
  background: var(--qo-surface-subtle);
}

.qo-seg-btn {
  min-height: 28px;
  padding: 0 10px;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: var(--qo-muted);
  font-size: 12px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}

.qo-seg-btn.active {
  background: var(--qo-surface);
  color: var(--qo-text);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.qo-callout {
  border-radius: 10px;
  padding: 10px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  font-size: 12.5px;
  line-height: 1.45;
  background: var(--qo-warning-soft);
  color: var(--qo-warning);
  font-weight: 550;
}

.qo-hint {
  font-size: 12.5px;
  color: var(--qo-muted);
  line-height: 1.45;
}

/* ---- Entity Cards Inside Editor ---- */
.qo-entity-card {
  border-radius: 12px;
  padding: 14px;
  background: var(--qo-surface-subtle);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.qo-entity-card.is-hidden {
  opacity: 0.65;
}

.qo-entity-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.qo-entity-title {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.qo-domain-pill {
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11.5px;
  font-weight: 700;
  background: var(--qo-surface);
  color: var(--qo-text);
}

.qo-state-pill {
  font-size: 12px;
  color: var(--qo-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.qo-entity-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 10px;
}

.qo-entity-toggles {
  display: flex;
  align-items: center;
  gap: 18px;
  flex-wrap: wrap;
}

.qo-color-swatches {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.qo-swatch {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2px solid transparent;
  cursor: pointer;
  transition: transform 0.12s ease;
}

.qo-swatch.selected {
  box-shadow: 0 0 0 2px var(--qo-surface), 0 0 0 4px var(--qo-text);
  transform: scale(1.06);
}

.qo-pre {
  background: var(--qo-surface-subtle);
  border-radius: 12px;
  padding: 14px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  line-height: 1.55;
  overflow: auto;
  max-height: 52vh;
  margin: 0;
  white-space: pre;
}

.qo-empty {
  text-align: center;
  padding: 56px 20px;
  color: var(--qo-muted);
  font-size: 14px;
  background: var(--qo-surface);
  border-radius: var(--qo-radius);
  border: 1px dashed var(--qo-border);
}

.qo-toast-wrap {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 200;
  display: flex;
  flex-direction: column;
  gap: 8px;
  pointer-events: none;
  max-width: calc(100vw - 28px);
}

.qo-toast {
  background: #111827;
  color: #f9fafb;
  padding: 10px 16px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 550;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
}
.qo-toast.error { background: var(--qo-error); }
.qo-toast.success { background: #15803d; }
.qo-toast.warn { background: #b45309; }

@media (max-width: 640px) {
  .qo-header-inner { padding: 8px 12px; }
  .qo-main { padding: 12px 12px 48px; gap: 12px; }
  .qo-grid { grid-template-columns: 1fr; }
  .qo-select { max-width: 100%; flex: 1 1 140px; }
  .qo-progress-inline { width: 100%; flex: 1 1 100%; }
  .qo-backdrop { padding: 0; align-items: flex-end; }
  .qo-sheet { max-width: 100%; max-height: 94vh; border-radius: 18px 18px 0 0; }
  .qo-sheet-header, .qo-sheet-body, .qo-sheet-footer { padding-left: 14px; padding-right: 14px; }
  .qo-footer-right { width: 100%; }
  .qo-footer-right .qo-btn { flex: 1 1 auto; }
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
    this._lang = null;

    // Live registries
    this._areas = [];
    this._labels = [];
    this._devices = [];
    this._entities = [];
    this._configEntries = new Map();
    this._exposedMap = {};
    this._exposeApiSupported = true;

    // Filter state
    this._tab = "needs";
    this._search = "";
    this._integrationFilter = "";
    this._modelFilter = "";
    this._groupByModel = false;
    this._hideVirtual = true;
    this._filtersOpen = false;

    // Live Event Catcher state
    this._liveEnabled = false;
    this._liveUnsub = null;
    this._liveEvents = [];

    // Active hardware test timers
    this._activeTests = new Map();

    // Modals & editor
    this._editor = null;
    this._showDisabledEntities = false;
    this._saving = false;
    this._confirmDialog = null;
    this._areaModal = null;
    this._labelModal = null;
    this._exportModal = null;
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
    if (this._hass && !this._loadedOnce) this._loadAll();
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
        for (const ce of configEntriesRes.value) this._configEntries.set(ce.entry_id, ce);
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
    for (const id of device.config_entries || []) {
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
        ? ce.title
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
    if (device.entry_type === "service" || device.disabled_by) return true;
    const domain = this._getDeviceIntegrationDomain(device);
    if (domain && VIRTUAL_INTEGRATIONS.has(domain)) return true;
    const ents = this._getDeviceEntities(device.id);
    const hasChild = this._devices.some((d) => d.via_device_id === device.id);
    return ents.length === 0 && !hasChild;
  }

  _isDeviceNeedsSetup(device) {
    const displayName = (device.name_by_user || device.name || "").trim();
    if (!device.area_id || isGenericDeviceName(displayName)) return true;
    const ents = this._getDeviceEntities(device.id).filter(
      (e) => !e.disabled_by && !e.hidden_by && !isIdentifyEntity(e)
    );
    const hasDevLabel = Array.isArray(device.labels) && device.labels.length > 0;
    const hasEntLabel = ents.some((e) => Array.isArray(e.labels) && e.labels.length > 0);
    return ents.length > 0 && !hasDevLabel && !hasEntLabel;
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
        return (a.name_by_user || a.name || "")
          .toLowerCase()
          .localeCompare((b.name_by_user || b.name || "").toLowerCase());
      });
  }

  _getDeviceQuickCaps(deviceId) {
    const ents = this._getDeviceEntities(deviceId).filter((e) => !e.disabled_by);
    return {
      lights: ents.filter((e) => getDomain(e.entity_id) === "light"),
      covers: ents.filter((e) => getDomain(e.entity_id) === "cover"),
      identifies: ents.filter((e) => isIdentifyEntity(e)),
      switches: ents.filter((e) => getDomain(e.entity_id) === "switch" && !e.hidden_by),
      ents,
    };
  }

  _formatEntitySummary(ents) {
    const langKey = this._lang === "en" ? "en" : "zh";
    const names = DOMAIN_NAMES[langKey];
    const counts = new Map();
    for (const e of ents) {
      if (e.hidden_by || isIdentifyEntity(e)) continue;
      const dom = getDomain(e.entity_id);
      counts.set(dom, (counts.get(dom) || 0) + 1);
    }
    return Array.from(counts.entries())
      .slice(0, 3)
      .map(([dom, cnt]) => {
        const label = names[dom] || dom;
        return cnt > 1 ? `${label}×${cnt}` : label;
      })
      .join(" / ");
  }

  // -------------------- Hardware Identification & Safety --------------------

  async _flashLight(entityId) {
    if (!this._hass || !entityId) return;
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
      } catch (_err) {}
    };

    try {
      if (wasOn) {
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

    const origPos = this._hass.states?.[entityId]?.attributes?.current_position;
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
    const wasOn = this._hass.states?.[entityId]?.state === "on";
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
    if (this._liveEnabled) await this._stopLiveCatch();
    else await this._startLiveCatch();
    this._render();
  }

  async _startLiveCatch() {
    if (!this._hass?.connection?.subscribeEvents) return;
    this._liveEnabled = true;
    try {
      this._liveUnsub = await this._hass.connection.subscribeEvents(
        (ev) => this._handleStateChanged(ev),
        "state_changed"
      );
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
    const allowed = new Set(["event", "binary_sensor", "switch", "light", "cover", "button", "lock"]);
    if (!allowed.has(domain)) return;
    if (domain !== "event" && oldState && oldState.state === newState.state) return;
    if (newState.state === "unavailable" || newState.state === "unknown") return;

    const regEntity = this._entities.find((e) => e.entity_id === entityId);
    if (!regEntity?.device_id) return;
    const device = this._devices.find((d) => d.id === regEntity.device_id);
    if (!device || (this._hideVirtual && this._isVirtualDevice(device))) return;

    const detail =
      domain === "event"
        ? newState.attributes?.event_type || newState.state
        : `${oldState?.state ?? "?"} → ${newState.state}`;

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

    if (!this._editor) this._render();
    else this._renderLiveEventsOnly();
  }

  _renderLiveEventsOnly() {
    const container = this.shadowRoot?.querySelector(".qo-live-list");
    if (container) container.innerHTML = this._renderLiveItemsHtml();
  }

  // -------------------- Device Editor --------------------

  async _openEditor(deviceId, autoFlash = false) {
    const device = this._devices.find((d) => d.id === deviceId);
    if (!device) return;

    const rawEntities = this._getDeviceEntities(device.id);
    const wasOrganized = !this._isDeviceNeedsSetup(device);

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
      strategy: wasOrganized ? "keep" : "smart",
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
        let initialName = e.name ?? "";
        if (isSinglePrimary && isPrimaryControllable(e) && !e.name) initialName = "";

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
      if (caps.lights[0]) this._flashLight(caps.lights[0].entity_id);
    }
  }

  _recomputeSmartEntityIds(draft, overrideAreaName) {
    if (!draft || draft.entityIdLocked || draft.strategy !== "smart") return;
    const areaName =
      overrideAreaName !== undefined
        ? overrideAreaName
        : this._getAreaById(draft.areaId)?.name || "";

    const ownOrigIds = new Set(draft.entities.map((e) => e.origEntityId));
    const takenIds = new Set();
    for (const e of this._entities) {
      if (!ownOrigIds.has(e.entity_id)) takenIds.add(e.entity_id);
    }

    for (const entDraft of draft.entities) {
      if (entDraft.disabled) continue;
      if (entDraft.isIdentify) {
        takenIds.add(entDraft.origEntityId);
        continue;
      }
      const nextId = buildSmartEntityId({
        entity: { entity_id: entDraft.origEntityId, original_name: entDraft.originalName },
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
      for (const ent of draft.entities) {
        if (this._activeTests.has(ent.origEntityId)) {
          const item = this._activeTests.get(ent.origEntityId);
          clearTimeout(item.timerId);
          this._activeTests.delete(ent.origEntityId);
          await item.restoreFn();
        }
      }

      const trimmedDevName = draft.nameByUser.trim();
      await this._hass.callWS({
        type: "config/device_registry/update",
        device_id: draft.deviceId,
        name_by_user: trimmedDevName || null,
        area_id: draft.areaId || null,
        labels: Array.from(draft.deviceLabels),
      });

      for (const ent of draft.entities) {
        if (ent.disabled) continue;

        const targetHidden = ent.isIdentify && draft.autoHideIdentify ? true : ent.hidden;
        const payload = {
          type: "config/entity_registry/update",
          entity_id: ent.origEntityId,
          labels: Array.from(ent.labels),
          hidden_by: targetHidden ? "user" : null,
        };

        const trimmedEntName = ent.name.trim();
        if (trimmedEntName) {
          payload.name = trimmedEntName;
        } else if (draft.isSinglePrimary && ent.hasEntityName && ent.originalName && !ent.isIdentify) {
          payload.name = "";
        } else if (ent.origName !== null) {
          payload.name = null;
        }

        if (ent.aliasesLoaded || ent.aliasesTouched) {
          payload.aliases = ent.aliasesText
            .split(/[,，\n]+/)
            .map((s) => s.trim())
            .filter(Boolean);
        }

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

        const desiredExpose = targetHidden ? false : ent.assistExpose;
        if (this._exposeApiSupported && desiredExpose !== ent.origAssistExpose) {
          try {
            await this._hass.callWS({
              type: "homeassistant/expose_entity",
              assistants: ["conversation"],
              entity_ids: [finalEntityId],
              should_expose: desiredExpose,
            });
          } catch (_err) {}
        }
      }

      this._toast(this._t.savedToast, "success");
      this._editor = null;
      this._saving = false;
      await this._loadAll();

      if (mode === "next") {
        if (nextDevice) await this._openEditor(nextDevice.id, false);
        else this._toast(this._t.noNextDevice, "success");
      } else if (mode === "flashNext") {
        if (nextLightDevice) await this._openEditor(nextLightDevice.id, true);
        else this._toast(this._t.noNextLight, "success");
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
    const payload = { type: "config/area_registry/create", name };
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
            lines.push(`        assist_exposed: ${Boolean(this._exposedMap?.[e.entity_id]?.conversation)}`);
          }
          if (e.hidden_by) lines.push("        hidden: true");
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
      case "toggle-filters":
        this._filtersOpen = !this._filtersOpen;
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
          const ent = this._editor.entities[Number(el.dataset.idx)];
          const lid = el.dataset.labelId;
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
        if (targetStrategy === "smart") this._recomputeSmartEntityIds(this._editor);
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
          const ent = this._editor.entities[Number(el.dataset.idx)];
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
          const ent = this._editor.entities[Number(el.dataset.idx)];
          if (ent) {
            ent.newEntityId = el.value;
            this._editor.strategy = "manual";
          }
        }
        break;
      case "editor-entity-aliases":
        if (this._editor) {
          const ent = this._editor.entities[Number(el.dataset.idx)];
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
    for (const inp of this.shadowRoot.querySelectorAll('input[data-field="editor-entity-id"]')) {
      const ent = this._editor.entities[Number(inp.dataset.idx)];
      if (ent && document.activeElement !== inp) inp.value = ent.newEntityId;
    }
  }

  _patchLiveStates() {
    if (!this.shadowRoot || !this._hass?.states) return;
    for (const el of this.shadowRoot.querySelectorAll("[data-live-state]")) {
      const st = this._hass.states[el.dataset.liveState];
      if (st) {
        const unit = st.attributes?.unit_of_measurement ? ` ${st.attributes.unit_of_measurement}` : "";
        el.textContent = `${st.state}${unit}`;
      }
    }
  }

  // -------------------- Render Helpers --------------------

  _renderToggleSwitch({ field, idx, checked, disabled, label, muted = false }) {
    const idxAttr = idx !== undefined ? `data-idx="${idx}"` : "";
    return `
      <label class="qo-switch-label ${muted ? "muted" : ""}">
        <span class="qo-switch">
          <input type="checkbox" data-field="${escapeHtml(field)}" ${idxAttr} ${checked ? "checked" : ""} ${disabled ? "disabled" : ""} />
          <span class="qo-switch-track"></span>
        </span>
        <span>${label}</span>
      </label>`;
  }

  _renderLabelChips(selectedSet, actionName, extraAttrs = "") {
    return this._labels
      .map((lbl) => {
        const sel = selectedSet.has(lbl.label_id);
        const col = resolveColor(lbl.color);
        const style = sel ? `background:${col};` : "";
        return `
          <button type="button" class="qo-tag qo-tag-btn ${sel ? "selected" : ""}" style="${style}"
            data-action="${actionName}" ${extraAttrs} data-label-id="${escapeHtml(lbl.label_id)}">
            <span class="qo-tag-dot" style="background:${col}"></span>
            <span>${escapeHtml(lbl.name)}</span>
          </button>`;
      })
      .join("");
  }

  _renderLiveItemsHtml() {
    return this._liveEvents
      .map(
        (ev) => `
        <div class="qo-live-item">
          <div>
            <div class="qo-live-name">${escapeHtml(ev.deviceName)}</div>
            <div class="qo-live-sub">${escapeHtml(ev.entityId)} · ${escapeHtml(ev.detail)} · ${escapeHtml(ev.ts)}</div>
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
    const entitySummary = this._formatEntitySummary(caps.ents);

    const metaParts = [device.model, this._getDeviceIntegrationLabel(device), entitySummary].filter(Boolean);

    // Collect up to 4 labels cleanly
    const labelIds = new Set(device.labels || []);
    for (const e of caps.ents) {
      for (const lid of e.labels || []) labelIds.add(lid);
    }
    const labelChips = Array.from(labelIds)
      .slice(0, 4)
      .map((lid) => {
        const lbl = this._getLabelById(lid);
        if (!lbl) return "";
        const col = resolveColor(lbl.color);
        return `<span class="qo-tag"><span class="qo-tag-dot" style="background:${col}"></span>${escapeHtml(lbl.name)}</span>`;
      })
      .join("");

    // Quick hardware test actions (clean tonal buttons, zero clutter)
    const quickButtons = [];
    if (caps.lights[0]) {
      const lid = caps.lights[0].entity_id;
      const active = this._activeTests.has(lid);
      quickButtons.push(
        `<button class="qo-btn qo-btn-sm ${active ? "qo-btn-warn" : "qo-btn-tonal"}" data-action="flash-light" data-entity-id="${escapeHtml(lid)}">${icon("bolt")}${
          active ? escapeHtml(t.flashing) : escapeHtml(t.flashLight(this._flashSeconds))
        }</button>`
      );
    }
    if (caps.covers[0]) {
      quickButtons.push(
        `<button class="qo-btn qo-btn-sm qo-btn-tonal" data-action="jog-cover" data-entity-id="${escapeHtml(caps.covers[0].entity_id)}">${icon("cover")}${escapeHtml(t.jogCover)}</button>`
      );
    }
    if (caps.identifies[0]) {
      quickButtons.push(
        `<button class="qo-btn qo-btn-sm" data-action="press-identify" data-entity-id="${escapeHtml(caps.identifies[0].entity_id)}">${icon("bell")}${escapeHtml(t.identify)}</button>`
      );
    }
    if (caps.switches[0] && !caps.lights[0] && !caps.covers[0]) {
      quickButtons.push(
        `<button class="qo-btn qo-btn-sm qo-btn-warn" data-action="test-switch" data-entity-id="${escapeHtml(caps.switches[0].entity_id)}" data-name="${escapeHtml(displayName)}">${icon("warn")}${escapeHtml(t.testSwitch)}</button>`
      );
    }

    return `
      <article class="qo-card">
        <div class="qo-card-head" data-action="open-editor" data-device-id="${escapeHtml(device.id)}">
          <div class="qo-card-title-group">
            <div class="qo-card-name">
              <span class="qo-status-dot ${needs ? "todo" : "done"}"></span>
              <span>${escapeHtml(displayName)}</span>
            </div>
            <div class="qo-card-meta">${escapeHtml(metaParts.join(" · "))}</div>
          </div>
          <span class="qo-area-tag ${area ? "" : "empty"}">
            ${area ? escapeHtml(area.name) : escapeHtml(t.unassignedArea)}
          </span>
        </div>

        ${labelChips ? `<div class="qo-tags-row">${labelChips}</div>` : ""}

        <div class="qo-card-footer">
          <div class="qo-card-quick">${quickButtons.join("")}</div>
          <button class="qo-btn qo-btn-sm ${needs ? "qo-btn-primary" : ""}" data-action="open-editor" data-device-id="${escapeHtml(device.id)}">
            ${icon("edit")}${escapeHtml(t.edit)}
          </button>
        </div>
      </article>`;
  }

  _renderDevicesSectionHtml(filtered) {
    if (filtered.length === 0) {
      return `<div class="qo-empty">${escapeHtml(this._t.noDevices)}</div>`;
    }
    if (!this._groupByModel) {
      return `<div class="qo-grid">${filtered.map((d) => this._renderDeviceCardHtml(d)).join("")}</div>`;
    }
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
        <div class="qo-group-title">
          <span>${escapeHtml(model)}</span>
          <span>${list.length}</span>
        </div>
        <div class="qo-grid">${list.map((d) => this._renderDeviceCardHtml(d)).join("")}</div>`
      )
      .join("");
  }

  _renderDeviceListOnly() {
    const slot = this.shadowRoot?.querySelector("#qo-device-list");
    if (slot) slot.innerHTML = this._renderDevicesSectionHtml(this._getFilteredDevices());
  }

  _renderEditorModalHtml() {
    const draft = this._editor;
    if (!draft) return "";
    const t = this._t;
    const dev = draft.originalDevice;
    const caps = this._getDeviceQuickCaps(dev.id);
    const activeEntities = draft.entities.map((ent, idx) => ({ ent, idx })).filter(({ ent }) => !ent.disabled);
    const disabledEntities = draft.entities.map((ent, idx) => ({ ent, idx })).filter(({ ent }) => ent.disabled);

    const headerQuick = [];
    if (caps.lights[0]) {
      const lid = caps.lights[0].entity_id;
      const active = this._activeTests.has(lid);
      headerQuick.push(
        `<button class="qo-btn qo-btn-sm ${active ? "qo-btn-warn" : "qo-btn-tonal"}" data-action="flash-light" data-entity-id="${escapeHtml(lid)}">${icon("bolt")}${
          active ? escapeHtml(t.flashing) : escapeHtml(t.flashLight(this._flashSeconds))
        }</button>`
      );
    }
    if (caps.covers[0]) {
      headerQuick.push(
        `<button class="qo-btn qo-btn-sm qo-btn-tonal" data-action="jog-cover" data-entity-id="${escapeHtml(caps.covers[0].entity_id)}">${icon("cover")}${escapeHtml(t.jogCover)}</button>`
      );
    }
    if (caps.identifies[0]) {
      headerQuick.push(
        `<button class="qo-btn qo-btn-sm" data-action="press-identify" data-entity-id="${escapeHtml(caps.identifies[0].entity_id)}">${icon("bell")}${escapeHtml(t.identify)}</button>`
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

      let inlineBtns = "";
      if (domain === "light") {
        const active = this._activeTests.has(ent.origEntityId);
        inlineBtns = `<button class="qo-btn qo-btn-sm ${active ? "qo-btn-warn" : "qo-btn-tonal"}" data-action="flash-light" data-entity-id="${escapeHtml(ent.origEntityId)}">${icon("bolt")}${
          active ? escapeHtml(t.flashing) : escapeHtml(t.flashLight(this._flashSeconds))
        }</button>`;
      } else if (domain === "cover") {
        inlineBtns = `<button class="qo-btn qo-btn-sm qo-btn-tonal" data-action="jog-cover" data-entity-id="${escapeHtml(ent.origEntityId)}">${icon("cover")}${escapeHtml(t.jogCover)}</button>`;
      } else if (domain === "button") {
        inlineBtns = `<button class="qo-btn qo-btn-sm" data-action="press-identify" data-entity-id="${escapeHtml(ent.origEntityId)}">${icon("bell")}${escapeHtml(t.identify)}</button>`;
      } else if (domain === "switch") {
        inlineBtns = `
          <button class="qo-btn qo-btn-sm qo-btn-warn" data-action="test-switch" data-entity-id="${escapeHtml(ent.origEntityId)}" data-name="${escapeHtml(ent.name || draft.nameByUser)}">${icon("warn")}${escapeHtml(t.testSwitch)}</button>
          <button class="qo-btn qo-btn-sm qo-btn-success" data-action="editor-always-on-guard" data-idx="${idx}">${icon("shield")}${escapeHtml(t.alwaysOnGuard)}</button>`;
      }

      return `
        <div class="qo-entity-card ${effectiveHidden ? "is-hidden" : ""}">
          <div class="qo-entity-top">
            <div class="qo-entity-title">
              <span class="qo-domain-pill">${escapeHtml(domain)}</span>
              ${liveText ? `<span class="qo-state-pill" data-live-state="${escapeHtml(ent.origEntityId)}">${escapeHtml(liveText)}</span>` : ""}
              ${ent.isIdentify ? `<span class="qo-state-pill">Identify</span>` : ""}
            </div>
            <div class="qo-card-quick">${inlineBtns}</div>
          </div>

          <div class="qo-entity-grid">
            <div class="qo-field">
              <label class="qo-label">${escapeHtml(t.entityNameLabel)}</label>
              <input class="qo-input" type="text" data-field="editor-entity-name" data-idx="${idx}"
                value="${escapeHtml(ent.name)}"
                placeholder="${escapeHtml(draft.isSinglePrimary && !ent.isIdentify ? t.entityNamePlaceholderSingle : t.entityNamePlaceholderMulti)}"
                ${ent.disabled ? "disabled" : ""} />
            </div>
            <div class="qo-field">
              <label class="qo-label">${idReadonly ? icon("lock") : ""}${escapeHtml(t.entityIdLabel)}</label>
              <input class="qo-input" type="text" data-field="editor-entity-id" data-idx="${idx}"
                value="${escapeHtml(ent.newEntityId)}" ${idReadonly ? "disabled" : ""} />
            </div>
          </div>

          <div class="qo-field">
            <label class="qo-label">${escapeHtml(t.aliasesLabel)}</label>
            <input class="qo-input" type="text" data-field="editor-entity-aliases" data-idx="${idx}"
              value="${escapeHtml(ent.aliasesText)}" placeholder="${escapeHtml(t.aliasesPlaceholder)}"
              ${ent.disabled ? "disabled" : ""} />
          </div>

          <div class="qo-entity-toggles">
            ${
              this._exposeApiSupported
                ? this._renderToggleSwitch({
                    field: "editor-entity-assist",
                    idx,
                    checked: ent.assistExpose && !effectiveHidden,
                    disabled: effectiveHidden || ent.disabled,
                    label: escapeHtml(t.assistExpose),
                  })
                : ""
            }
            ${this._renderToggleSwitch({
              field: "editor-entity-hidden",
              idx,
              checked: effectiveHidden,
              disabled: (ent.isIdentify && draft.autoHideIdentify) || ent.disabled,
              label: escapeHtml(t.hiddenToggle),
            })}
          </div>

          ${
            this._labels.length > 0
              ? `<div class="qo-tags-row">${this._renderLabelChips(ent.labels, "editor-toggle-entity-label", `data-idx="${idx}"`)}</div>`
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
            <div class="qo-card-quick">
              ${headerQuick.join("")}
              <button class="qo-btn qo-btn-ghost qo-btn-icon" data-action="close-editor" aria-label="Close">${icon("close")}</button>
            </div>
          </div>

          <div class="qo-sheet-body">
            <div class="qo-section">
              <div class="qo-section-head">
                <span class="qo-section-title">${escapeHtml(t.editorRoom)}</span>
                <button type="button" class="qo-btn qo-btn-ghost qo-btn-sm" data-action="open-area-modal">${icon("plus")}${escapeHtml(t.newArea)}</button>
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

            <div class="qo-section">
              <div class="qo-section-head">
                <span class="qo-section-title">${escapeHtml(t.editorDevice)}</span>
                <button type="button" class="qo-btn qo-btn-ghost qo-btn-sm" data-action="open-label-modal">${icon("plus")}${escapeHtml(t.newLabel)}</button>
              </div>
              <div class="qo-field">
                <label class="qo-label">${escapeHtml(t.deviceNameLabel)}</label>
                <div class="qo-field-row">
                  <input class="qo-input" type="text" data-field="editor-device-name"
                    value="${escapeHtml(draft.nameByUser)}" placeholder="${escapeHtml(t.deviceNamePlaceholder)}" />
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
                      <div class="qo-tags-row">${this._renderLabelChips(draft.deviceLabels, "editor-toggle-device-label")}</div>
                    </div>`
                  : ""
              }
            </div>

            <div class="qo-section">
              <div class="qo-section-head">
                <span class="qo-section-title">${escapeHtml(t.editorEntities)}</span>
                <div class="qo-segmented">
                  <button type="button" class="qo-seg-btn ${draft.strategy === "smart" ? "active" : ""}" data-action="editor-set-strategy" data-strategy="smart">${escapeHtml(t.strategySmart)}</button>
                  <button type="button" class="qo-seg-btn ${draft.strategy === "keep" ? "active" : ""}" data-action="editor-set-strategy" data-strategy="keep">${escapeHtml(t.strategyKeep)}</button>
                  <button type="button" class="qo-seg-btn ${draft.strategy === "manual" ? "active" : ""}" data-action="editor-set-strategy" data-strategy="manual">${escapeHtml(t.strategyManual)}</button>
                </div>
              </div>

              ${
                draft.entityIdLocked
                  ? `<div class="qo-callout">
                      <span>${escapeHtml(t.lockedBanner)}</span>
                      <button type="button" class="qo-btn qo-btn-sm qo-btn-warn" data-action="editor-unlock-ids">${icon("unlock")}${escapeHtml(t.unlockBtn)}</button>
                    </div>`
                  : ""
              }

              ${draft.isSinglePrimary ? `<div class="qo-hint">${escapeHtml(t.singlePrimaryHint)}</div>` : ""}

              ${
                draft.entities.some((e) => e.isIdentify)
                  ? this._renderToggleSwitch({
                      field: "editor-auto-hide-identify",
                      checked: draft.autoHideIdentify,
                      label: escapeHtml(t.autoHideIdentify),
                    })
                  : ""
              }

              ${activeEntities.map(renderEntityRow).join("")}

              ${
                disabledEntities.length > 0
                  ? `<div>
                      <button type="button" class="qo-btn qo-btn-ghost qo-btn-sm" data-action="toggle-disabled-entities">
                        ${escapeHtml(this._showDisabledEntities ? t.hideDisabled : t.showDisabled(disabledEntities.length))}
                      </button>
                    </div>
                    ${this._showDisabledEntities ? disabledEntities.map(renderEntityRow).join("") : ""}`
                  : ""
              }
            </div>
          </div>

          <div class="qo-sheet-footer">
            <button type="button" class="qo-btn qo-btn-ghost" data-action="close-editor" ${this._saving ? "disabled" : ""}>
              ${escapeHtml(t.cancel)}
            </button>
            <div class="qo-footer-right">
              <button type="button" class="qo-btn" data-action="save-close" ${this._saving ? "disabled" : ""}>
                ${escapeHtml(this._saving ? t.saving : t.save)}
              </button>
              <button type="button" class="qo-btn qo-btn-primary" data-action="save-next" ${this._saving ? "disabled" : ""}>
                ${escapeHtml(t.saveNext)}
              </button>
              ${
                hasNextLight
                  ? `<button type="button" class="qo-btn qo-btn-warn" data-action="save-flash-next" ${this._saving ? "disabled" : ""}>
                      ${icon("bolt")}${escapeHtml(t.saveFlashNext)}
                    </button>`
                  : ""
              }
            </div>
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
            <button class="qo-btn qo-btn-ghost qo-btn-icon" data-action="close-area-modal">${icon("close")}</button>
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
                    <div class="qo-tags-row">${this._renderLabelChips(this._areaModal.labels, "toggle-area-modal-label")}</div>
                  </div>`
                : ""
            }
          </div>
          <div class="qo-sheet-footer">
            <button class="qo-btn qo-btn-ghost" data-action="close-area-modal">${escapeHtml(t.cancel)}</button>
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
            <button class="qo-btn qo-btn-ghost qo-btn-icon" data-action="close-label-modal">${icon("close")}</button>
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
            <button class="qo-btn qo-btn-ghost" data-action="close-label-modal">${escapeHtml(t.cancel)}</button>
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
            <button class="qo-btn qo-btn-ghost qo-btn-icon" data-action="close-export">${icon("close")}</button>
          </div>
          <div class="qo-sheet-body">
            <div>
              <div class="qo-tabs">
                <button class="qo-tab ${scope === "visible" ? "active" : ""}" data-action="set-export-scope" data-scope="visible">${escapeHtml(t.exportScopeAll)}</button>
                <button class="qo-tab ${scope === "done" ? "active" : ""}" data-action="set-export-scope" data-scope="done">${escapeHtml(t.exportScopeDone)}</button>
              </div>
            </div>
            <pre class="qo-pre">${escapeHtml(yamlText)}</pre>
          </div>
          <div class="qo-sheet-footer">
            <button class="qo-btn qo-btn-ghost" data-action="close-export">${escapeHtml(t.cancel)}</button>
            <div class="qo-footer-right">
              <button class="qo-btn" data-action="copy-yaml">${icon("copy")}${escapeHtml(t.copyYaml)}</button>
              <button class="qo-btn qo-btn-primary" data-action="download-yaml">${icon("download")}${escapeHtml(t.downloadYaml)}</button>
            </div>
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
          <div class="qo-sheet-body" style="white-space:pre-line;font-size:14px;line-height:1.6;">
            ${escapeHtml(c.body)}
          </div>
          <div class="qo-sheet-footer">
            <button class="qo-btn qo-btn-ghost" data-action="confirm-cancel">${escapeHtml(this._t.cancel)}</button>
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
    const showFilterRow = !this._narrow || this._filtersOpen;
    const activeFilterCount =
      (this._integrationFilter ? 1 : 0) +
      (this._modelFilter ? 1 : 0) +
      (this._groupByModel ? 1 : 0) +
      (!this._hideVirtual ? 1 : 0);

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="qo-shell">
        <header class="qo-header">
          <div class="qo-header-inner">
            <div class="qo-header-left">
              ${this._narrow ? `<button class="qo-btn qo-btn-ghost qo-btn-icon" data-action="toggle-menu" aria-label="Menu">${icon("menu")}</button>` : ""}
              <span class="qo-brand-icon">${icon("bolt")}</span>
              <h1 class="qo-title">${escapeHtml(panelTitle)}</h1>
            </div>
            <div class="qo-header-actions">
              <button class="qo-btn ${this._liveEnabled ? "qo-btn-live-on" : ""}" data-action="toggle-live">
                ${this._liveEnabled ? `<span class="qo-pulse"></span>` : icon("radio")}
                <span>${escapeHtml(this._liveEnabled ? t.liveListening : t.liveListen)}</span>
              </button>
              <button class="qo-btn qo-btn-ghost" data-action="open-area-modal" title="${escapeHtml(t.newArea)}">
                ${icon("room")}${this._narrow ? "" : `<span>${escapeHtml(t.newArea)}</span>`}
              </button>
              <button class="qo-btn qo-btn-ghost" data-action="open-label-modal" title="${escapeHtml(t.newLabel)}">
                ${icon("tag")}${this._narrow ? "" : `<span>${escapeHtml(t.newLabel)}</span>`}
              </button>
              <button class="qo-btn qo-btn-ghost" data-action="open-export" title="${escapeHtml(t.exportYaml)}">
                ${icon("download")}${this._narrow ? "" : `<span>${escapeHtml(t.exportYaml)}</span>`}
              </button>
              <button class="qo-btn qo-btn-ghost qo-btn-icon" data-action="refresh" title="${escapeHtml(t.refresh)}">
                ${icon("refresh")}
              </button>
              <button class="qo-btn qo-btn-ghost qo-btn-sm" data-action="toggle-lang">
                ${this._lang === "en" ? "中文" : "EN"}
              </button>
            </div>
          </div>
        </header>

        <main class="qo-main">
          ${
            this._activeTests.size > 0
              ? `<div class="qo-banner qo-banner-warn">
                  <span>${escapeHtml(t.activeFlashBanner(this._activeTests.size))}</span>
                  <button class="qo-btn qo-btn-sm qo-btn-warn" data-action="restore-all">${escapeHtml(t.restoreAll)}</button>
                </div>`
              : ""
          }

          ${
            this._liveEnabled
              ? `<section class="qo-banner qo-banner-live">
                  <div class="qo-live-top">
                    <span>${escapeHtml(t.liveHint)}</span>
                    ${this._liveEvents.length > 0 ? `<button class="qo-btn qo-btn-sm qo-btn-ghost" data-action="clear-live">${escapeHtml(t.clearLive)}</button>` : ""}
                  </div>
                  ${this._liveEvents.length > 0 ? `<div class="qo-live-list">${this._renderLiveItemsHtml()}</div>` : ""}
                </section>`
              : ""
          }

          <section class="qo-controls">
            <div class="qo-overview-row">
              <div class="qo-tabs" role="tablist">
                <button class="qo-tab ${this._tab === "needs" ? "active" : ""}" data-action="set-tab" data-tab="needs">
                  ${escapeHtml(t.tabNeeds)} <span class="qo-tab-num">${needsCount}</span>
                </button>
                <button class="qo-tab ${this._tab === "done" ? "active" : ""}" data-action="set-tab" data-tab="done">
                  ${escapeHtml(t.tabDone)} <span class="qo-tab-num">${doneCount}</span>
                </button>
                <button class="qo-tab ${this._tab === "all" ? "active" : ""}" data-action="set-tab" data-tab="all">
                  ${escapeHtml(t.tabAll)} <span class="qo-tab-num">${scoped.length}</span>
                </button>
              </div>

              <div class="qo-progress-inline" title="${escapeHtml(t.progressLabel(doneCount, scoped.length, needsCount))}">
                <span class="qo-progress-text">${escapeHtml(t.progressLabel(doneCount, scoped.length, needsCount))}</span>
                <div class="qo-progress-track">
                  <div class="qo-progress-fill" style="width:${pct}%"></div>
                </div>
              </div>
            </div>

            <div class="qo-toolbar-row">
              <div class="qo-search-wrap">
                ${icon("search")}
                <input class="qo-input qo-search-input" type="search" data-field="search"
                  value="${escapeHtml(this._search)}"
                  placeholder="${escapeHtml(t.searchPlaceholder)}" />
              </div>

              ${
                this._narrow
                  ? `<button class="qo-btn ${activeFilterCount > 0 ? "qo-btn-tonal" : ""}" data-action="toggle-filters">
                      ${icon("sliders")}${escapeHtml(t.filtersBtn)}${activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
                    </button>`
                  : ""
              }

              ${
                showFilterRow
                  ? `<select class="qo-select" data-field="integration-filter">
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

                    <div class="qo-filter-extras">
                      ${this._renderToggleSwitch({
                        field: "group-by-model",
                        checked: this._groupByModel,
                        label: escapeHtml(t.groupByModel),
                        muted: true,
                      })}
                      ${this._renderToggleSwitch({
                        field: "hide-virtual",
                        checked: this._hideVirtual,
                        label: escapeHtml(t.hideVirtual),
                        muted: true,
                      })}
                    </div>`
                  : ""
              }
            </div>
          </section>

          <section id="qo-device-list">
            ${
              this._loading
                ? `<div class="qo-empty">${escapeHtml(t.loading)}</div>`
                : this._loadError
                ? `<div class="qo-empty">${escapeHtml(t.loadError)}: ${escapeHtml(this._loadError)}</div>`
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
