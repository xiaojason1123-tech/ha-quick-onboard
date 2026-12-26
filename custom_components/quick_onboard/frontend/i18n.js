/**
 * Quick Onboard — Bilingual (zh / en) UI strings, domain names, state formatters, and diff labels.
 */

export const DOMAIN_NAMES = {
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
    update: "固件",
    scene: "场景",
    script: "脚本",
    remote: "遥控",
    humidifier: "加湿器",
    water_heater: "热水器",
    valve: "阀门",
    siren: "警报",
    text: "文本",
    device_tracker: "定位",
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
    update: "Update",
    scene: "Scene",
    script: "Script",
    remote: "Remote",
    humidifier: "Humidifier",
    water_heater: "Water Heater",
    valve: "Valve",
    siren: "Siren",
    text: "Text",
    device_tracker: "Tracker",
  },
};

export const COLOR_NAMES = {
  zh: {
    red: "红色",
    orange: "橙色",
    amber: "琥珀色",
    green: "绿色",
    teal: "青绿色",
    cyan: "青色",
    blue: "蓝色",
    indigo: "靛蓝色",
    purple: "紫色",
    pink: "粉色",
    brown: "棕色",
    "blue-grey": "蓝灰色",
  },
  en: {
    red: "Red",
    orange: "Orange",
    amber: "Amber",
    green: "Green",
    teal: "Teal",
    cyan: "Cyan",
    blue: "Blue",
    indigo: "Indigo",
    purple: "Purple",
    pink: "Pink",
    brown: "Brown",
    "blue-grey": "Blue Grey",
  },
};

export const SEVERITY_META = {
  zh: {
    high: { label: "高风险", iconName: "warn" },
    medium: { label: "建议优化", iconName: "info" },
    info: { label: "提醒", iconName: "info" },
  },
  en: {
    high: { label: "High", iconName: "warn" },
    medium: { label: "Medium", iconName: "info" },
    info: { label: "Info", iconName: "info" },
  },
};

export const DIFF_FIELD_META = {
  zh: {
    name: { label: "名称", iconName: "edit" },
    area: { label: "房间", iconName: "room" },
    labels: { label: "标签", iconName: "tag" },
    aliases: { label: "语音别名", iconName: "message" },
    assist: { label: "语音暴露", iconName: "mic" },
    entity_id: { label: "实体 ID", iconName: "hash" },
    hidden: { label: "隐藏状态", iconName: "eyeOff" },
  },
  en: {
    name: { label: "Name", iconName: "edit" },
    area: { label: "Area", iconName: "room" },
    labels: { label: "Labels", iconName: "tag" },
    aliases: { label: "Aliases", iconName: "message" },
    assist: { label: "Voice Assist", iconName: "mic" },
    entity_id: { label: "Entity ID", iconName: "hash" },
    hidden: { label: "Hidden", iconName: "eyeOff" },
  },
};

const EVENT_TYPE_LABELS_ZH = {
  single: "单击",
  single_press: "单击",
  press: "按下",
  initial_press: "按下（单击）",
  short_release: "短按松开",
  double: "双击",
  double_press: "双击",
  triple: "三击",
  quadruple: "四击",
  multi_press_1: "单击",
  multi_press_2: "双击",
  multi_press_3: "三击",
  multi_press_4: "四击",
  multi_press_ongoing: "连击中",
  multi_press_complete: "连击完成",
  long: "长按",
  long_press: "长按",
  long_release: "长按松开",
  hold: "长按",
  release: "松开",
  flip90: "翻转 90°",
  flip180: "翻转 180°",
  shake: "摇晃",
  rotate: "旋转",
  rotate_left: "左旋",
  rotate_right: "右旋",
  tap: "轻敲",
  slide: "滑动",
  fall: "跌落",
};

/**
 * Format a localized entity domain label.
 */
export function getDomainLabel(domain, lang = "zh") {
  const table = DOMAIN_NAMES[lang === "en" ? "en" : "zh"];
  return table[domain] || domain;
}

/**
 * Format a localized event type name (for wireless buttons / cubes).
 */
export function formatEventType(eventType, lang = "zh") {
  const raw = String(eventType || "").trim();
  if (!raw) return "";
  if (lang === "en") return raw.replace(/_/g, " ");
  const key = raw.toLowerCase();
  return EVENT_TYPE_LABELS_ZH[key] || raw;
}

/**
 * Format a live Home Assistant entity state into a localized label + semantic icon + tone.
 * Returns { text, iconName, tone } where tone is one of:
 * "light-on" | "on" | "off" | "offline" | "warn" | "heat" | "cool" | "info" | "muted"
 */
export function formatEntityState({
  domain,
  state,
  attributes = {},
  isIdentify = false,
  lang = "zh",
  compact = false,
}) {
  const isZh = lang !== "en";
  const st = String(state ?? "").trim();
  const low = st.toLowerCase();
  const unit = attributes?.unit_of_measurement || "";
  const dc = String(attributes?.device_class || "").toLowerCase();

  if (domain === "button") {
    if (low === "unavailable") {
      return { text: isZh ? "离线" : "Offline", iconName: "wifiOff", tone: "offline" };
    }
    return isIdentify
      ? { text: isZh ? "识别按键" : "Identify", iconName: "bell", tone: "info" }
      : { text: isZh ? "按键" : "Button", iconName: "buttonPress", tone: "muted" };
  }

  if (low === "unavailable") {
    return { text: isZh ? "离线" : "Offline", iconName: "wifiOff", tone: "offline" };
  }
  if (!st || low === "unknown") {
    return { text: isZh ? "未知" : "Unknown", iconName: "info", tone: "muted" };
  }

  if (domain === "light") {
    if (low === "on") {
      const pct =
        typeof attributes?.brightness === "number"
          ? `${Math.round((attributes.brightness / 255) * 100)}%`
          : "";
      const base = isZh ? (compact ? "开" : "已开") : "ON";
      return { text: pct ? `${base} ${pct}` : base, iconName: "bulbOn", tone: "light-on" };
    }
    if (low === "off") {
      return { text: isZh ? (compact ? "关" : "已关") : "OFF", iconName: "catLight", tone: "off" };
    }
  }

  if (domain === "switch") {
    if (low === "on") {
      return { text: isZh ? (compact ? "开" : "已开启") : "ON", iconName: "toggleOn", tone: "on" };
    }
    if (low === "off") {
      return { text: isZh ? (compact ? "关" : "已关闭") : "OFF", iconName: "toggleOff", tone: "off" };
    }
  }

  if (domain === "fan") {
    if (low === "on") {
      return { text: isZh ? (compact ? "开" : "运行中") : "ON", iconName: "catFan", tone: "on" };
    }
    if (low === "off") {
      return { text: isZh ? (compact ? "关" : "已关闭") : "OFF", iconName: "toggleOff", tone: "off" };
    }
  }

  if (domain === "cover") {
    const pos = typeof attributes?.current_position === "number" ? attributes.current_position : null;
    if (low === "open" || low === "opening") {
      if (pos !== null) {
        return {
          text: isZh ? `开 ${pos}%` : `Open ${pos}%`,
          iconName: "cover",
          tone: pos > 0 ? "info" : "off",
        };
      }
      return {
        text: isZh ? (low === "opening" ? "打开中" : "已打开") : low === "opening" ? "Opening" : "Open",
        iconName: "cover",
        tone: "info",
      };
    }
    if (low === "closed" || low === "closing") {
      return {
        text: isZh ? (low === "closing" ? "关闭中" : "已关闭") : low === "closing" ? "Closing" : "Closed",
        iconName: "cover",
        tone: "off",
      };
    }
  }

  if (domain === "climate") {
    if (low === "heat") return { text: isZh ? "制热" : "Heat", iconName: "flame", tone: "heat" };
    if (low === "cool") return { text: isZh ? "制冷" : "Cool", iconName: "snowflake", tone: "cool" };
    if (low === "heat_cool" || low === "auto") {
      return { text: isZh ? "自动" : "Auto", iconName: "catClimate", tone: "info" };
    }
    if (low === "dry") return { text: isZh ? "除湿" : "Dry", iconName: "catClimate", tone: "info" };
    if (low === "fan_only") return { text: isZh ? "送风" : "Fan", iconName: "catFan", tone: "info" };
    if (low === "off") {
      return { text: isZh ? (compact ? "关" : "已关闭") : "OFF", iconName: "toggleOff", tone: "off" };
    }
  }

  if (domain === "water_heater") {
    const temp = typeof attributes?.temperature === "number" ? `${attributes.temperature}°C` : "";
    if (low === "off") {
      return { text: isZh ? (compact ? "关" : "已关闭") : "OFF", iconName: "toggleOff", tone: "off" };
    }
    if (["eco", "electric", "gas", "heat_pump", "high_demand", "performance", "on"].includes(low)) {
      const base = isZh ? (low === "eco" ? "节能" : "加热") : low === "eco" ? "Eco" : "On";
      return { text: temp ? `${base} ${temp}` : base, iconName: "flame", tone: "heat" };
    }
  }

  if (domain === "humidifier") {
    if (low === "on") {
      const hum = typeof attributes?.humidity === "number" ? `${attributes.humidity}%` : "";
      const base = isZh ? (compact ? "开" : "运行中") : "ON";
      return { text: hum ? `${base} ${hum}` : base, iconName: "catClimate", tone: "info" };
    }
    if (low === "off") {
      return { text: isZh ? (compact ? "关" : "已关闭") : "OFF", iconName: "toggleOff", tone: "off" };
    }
  }

  if (domain === "lock") {
    if (low === "locked") return { text: isZh ? "已上锁" : "Locked", iconName: "lock", tone: "on" };
    if (low === "unlocked") return { text: isZh ? "已解锁" : "Unlocked", iconName: "unlock", tone: "warn" };
  }

  if (domain === "binary_sensor") {
    const isDoor = ["door", "window", "opening", "garage_door"].includes(dc);
    const isMotion = ["motion", "occupancy", "presence"].includes(dc);
    const isAlert = ["moisture", "smoke", "gas", "problem", "safety", "tamper"].includes(dc);
    if (low === "on") {
      const text = isZh
        ? isDoor
          ? "已打开"
          : isMotion
          ? "有人"
          : isAlert
          ? "告警"
          : "已触发"
        : isDoor
        ? "Open"
        : isMotion
        ? "Detected"
        : isAlert
        ? "Alert"
        : "On";
      return { text, iconName: "binaryOn", tone: isAlert ? "warn" : "on" };
    }
    if (low === "off") {
      const text = isZh
        ? isDoor
          ? "已闭合"
          : isMotion
          ? "无人"
          : "正常"
        : isDoor
        ? "Closed"
        : isMotion
        ? "Clear"
        : "Clear";
      return { text, iconName: "binaryOff", tone: "off" };
    }
  }

  if (domain === "event") {
    const evType = formatEventType(attributes?.event_type, lang);
    return {
      text: evType || (isZh ? "就绪" : "Ready"),
      iconName: "catRemote",
      tone: evType ? "info" : "muted",
    };
  }

  if (domain === "sensor") {
    const num = Number(st);
    if (dc === "battery" && Number.isFinite(num)) {
      const lowBat = num >= 0 && num < 20;
      return {
        text: `${Math.round(num)}%`,
        iconName: lowBat ? "batteryLow" : "battery",
        tone: lowBat ? "warn" : "muted",
      };
    }
    if (dc === "temperature" || unit === "°C" || unit === "°F") {
      return { text: `${st}${unit ? " " + unit : ""}`, iconName: "catClimate", tone: "muted" };
    }
    return { text: `${st}${unit ? " " + unit : ""}`, iconName: "catSensor", tone: "muted" };
  }

  // Generic state translations
  if (low === "on") return { text: isZh ? "开启" : "ON", iconName: "toggleOn", tone: "on" };
  if (low === "off") return { text: isZh ? "关闭" : "OFF", iconName: "toggleOff", tone: "off" };
  if (low === "idle") return { text: isZh ? "空闲" : "Idle", iconName: "info", tone: "muted" };
  if (low === "standby") return { text: isZh ? "待机" : "Standby", iconName: "power", tone: "muted" };
  if (low === "playing") return { text: isZh ? "播放中" : "Playing", iconName: "catMedia", tone: "on" };
  if (low === "paused") return { text: isZh ? "已暂停" : "Paused", iconName: "catMedia", tone: "muted" };
  if (low === "cleaning") return { text: isZh ? "清扫中" : "Cleaning", iconName: "catVacuum", tone: "on" };
  if (low === "docked") return { text: isZh ? "已回充" : "Docked", iconName: "catVacuum", tone: "muted" };
  if (low === "home") return { text: isZh ? "在家" : "Home", iconName: "room", tone: "on" };
  if (low === "not_home") return { text: isZh ? "离家" : "Away", iconName: "room", tone: "muted" };

  return { text: `${st}${unit ? " " + unit : ""}`, iconName: "", tone: "muted" };
}

/**
 * Localize AI / YAML diff field keys (e.g. "name", "labels", "light.x labels") with an icon key.
 * Returns { label, iconName, baseKey }
 */
export function formatDiffField(rawField, lang = "zh") {
  const isZh = lang !== "en";
  const table = DIFF_FIELD_META[isZh ? "zh" : "en"];
  const raw = String(rawField || "").trim();
  const low = raw.toLowerCase();

  if (table[low]) {
    return { label: table[low].label, iconName: table[low].iconName, baseKey: low };
  }

  // Match entity-scoped diff fields like "light.study_strip labels" or "switch.s1 Assist"
  const m = raw.match(/^([a-z0-9_]+\.[a-z0-9_]+)\s+([a-z_]+)$/i);
  if (m) {
    const eid = m[1];
    const subKey = m[2].toLowerCase();
    const meta = table[subKey];
    if (meta) {
      return { label: `${eid} · ${meta.label}`, iconName: meta.iconName, baseKey: subKey };
    }
  }

  return { label: raw, iconName: "edit", baseKey: low };
}

/**
 * Localize AI / YAML diff values (e.g., ON/OFF, true/false, label IDs -> display names).
 * Returns { text, iconName }
 */
export function formatDiffValue(baseKey, rawVal, { lang = "zh", labels = [] } = {}) {
  const isZh = lang !== "en";
  const val = String(rawVal ?? "").trim();
  if (!val || val === "—") return { text: "—", iconName: "" };

  if (baseKey === "assist") {
    if (val.toUpperCase() === "ON") {
      return { text: isZh ? "开启" : "ON", iconName: "toggleOn" };
    }
    if (val.toUpperCase() === "OFF") {
      return { text: isZh ? "关闭" : "OFF", iconName: "toggleOff" };
    }
  }

  if (baseKey === "hidden") {
    if (val.toLowerCase() === "true") {
      return { text: isZh ? "已隐藏" : "Hidden", iconName: "eyeOff" };
    }
    if (val.toLowerCase() === "false") {
      return { text: isZh ? "显示" : "Visible", iconName: "eye" };
    }
  }

  if (baseKey === "labels" && labels.length > 0) {
    const byId = new Map(labels.map((l) => [l.label_id, l.name]));
    const mapped = val
      .split(/\s*,\s*/)
      .filter(Boolean)
      .map((item) => byId.get(item) || item)
      .join("、");
    return { text: mapped || val, iconName: "" };
  }

  return { text: val, iconName: "" };
}

export const I18N = {
  zh: {
    appTitle: "设备快录",
    liveListen: "实时监听",
    liveListening: "监听中",
    liveHint: "实时监听已开启 — 按无线开关、翻魔方或触发传感器将立即置顶",
    liveCatchError: "实时监听启动失败",
    editNow: "去编辑",
    clearLive: "清空",
    walkMode: "巡房模式",
    walkModeActive: (name) => `巡房：${name}`,
    walkBannerHint: (name, done, total) =>
      `已锁定「${name}」— 打开待整理设备将自动预选房间并顺延序号（本房已整理 ${done}/${total}）`,
    walkSelectRoom: "选择巡房目标房间",
    walkExit: "退出巡房",
    auditBtn: "体检",
    auditTitle: "全屋智能体检",
    auditClean: "太棒了！当前全屋设备配置很健康，未发现异常项",
    auditSummary: (total) => `共检出 ${total} 项可优化或需关注的问题`,
    auditFixBtn: (n) => `一键修复 (${n})`,
    auditFixUndoLabel: (n) => `体检一键修复 (${n})`,
    auditLocateBtn: "查看定位",
    auditFixedToast: (n) => `已完成一键修复（${n} 项），支持随时撤销`,
    auditRuleIdentify: "未隐藏的设备识别按键",
    auditRuleIdentifyDesc: "认亲完成后建议隐藏识别按键（HA 中文常显示为「确认」）并关闭语音暴露，避免仪表盘与语音列表杂乱",
    auditRuleDuplicate: "设备名称重复",
    auditRuleDuplicateDesc: "同名设备会导致语音助手与自动化难以区分，建议添加方位或序号",
    auditRuleAssist: "疑似误暴露给语音助手 / AI",
    auditRuleAssistDesc: "常供电保护开关、电池/诊断传感或隐藏实体不应暴露给语音控制",
    auditRuleRedundant: "主实体名称冗余后缀",
    auditRuleRedundantDesc: "单功能主实体仍保留了灯泡 / 开关等通用后缀，建议清空以自动继承设备名",
    auditRuleOffline: "离线 / 不可用或迁移残留设备",
    auditRuleOfflineDesc: "设备主实体处于不可用或长期未知状态（如跨网关迁移后旧网关遗留的幽灵开关），建议排查或直接停用",
    auditRuleLowBattery: "低电量设备 (<20%)",
    auditRuleLowBatteryDesc: "电量偏低，建议及时更换电池",
    auditRuleUnprotectedRelay: "常供电继电器保护冲突 / 未隐藏",
    auditRuleUnprotectedRelayDesc: "常供电继电器同时存在离家/睡眠必关标签，或尚未隐藏防误触；一键修复将自动移除冲突标签、隐藏并关闭语音暴露",
    auditRuleAreaMismatch: "设备名称与归属房间前缀错位",
    auditRuleAreaMismatchDesc: "设备归属房间与名称开头的房间前缀不一致（如跨房调整后未同步改名），建议点开修正",
    auditAreaMismatchChip: (name, area) => `${name}（在 ${area}）`,
    undoBtn: "撤销",
    undoWithCount: (n) => `撤销 (${n})`,
    undoSuccess: (label) => `已撤销：${label}`,
    undoFail: "撤销失败",
    manageBtn: "管理",
    manageTitle: "管理房间与标签",
    manageAreasTab: "房间",
    manageLabelsTab: "标签",
    manageDeviceCount: (n) => `${n} 台设备`,
    floorLabel: "所属楼层（可选）",
    noFloor: "不指定楼层",
    editAreaTitle: "编辑房间",
    editLabelTitle: "编辑标签",
    areaUpdated: "房间已更新",
    areaDeleted: "房间已删除",
    labelUpdated: "标签已更新",
    labelDeleted: "标签已删除",
    confirmDeleteAreaTitle: "删除房间？",
    confirmDeleteAreaBody: (name, count) =>
      `确定删除房间「${name}」吗？\n\n当前有 ${count} 台设备归属该房间，删除后它们将变为「未分房」。`,
    confirmDeleteLabelTitle: "删除标签？",
    confirmDeleteLabelBody: (name, count) =>
      `确定删除标签「${name}」吗？\n\n当前有 ${count} 台设备或实体使用了该标签，删除后将自动移除。`,
    deleteBtn: "删除",
    newArea: "新建房间",
    newLabel: "新建标签",
    yamlSyncBtn: "配置同步",
    yamlSyncUndoLabel: (n) => `配置导入同步 (${n})`,
    exportYaml: "导出配置",
    importYaml: "导入同步",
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
    allHubs: "全部父网关 / 网桥",
    allModels: "全部型号",
    sortDefault: "默认（待整理优先）",
    sortUnassignedFirst: "未分房 / 默认名置顶",
    sortNameAsc: "按名称 A→Z",
    groupNone: "不分组",
    groupByRoom: "按房间/楼层分组",
    groupByModel: "按型号分组",
    hideVirtual: "隐藏虚拟设备",
    batchSelectBtn: "多选",
    batchSelectAll: "全选当前",
    batchSelectGroup: "全选本组",
    batchClear: "取消选择",
    batchSelectedCount: (n) => `已选 ${n} 台`,
    batchAreaBtn: "批量分房",
    batchLabelBtn: "批量标签",
    batchRenameBtn: "批量命名",
    batchAssistOnBtn: "开启语音",
    batchAssistOffBtn: "关闭语音",
    batchHideIdentifyBtn: "隐藏识别键",
    batchAiPolishBtn: "AI 润色",
    batchModalAreaTitle: (n) => `为 ${n} 台设备批量分配房间`,
    batchModalLabelTitle: (n) => `为 ${n} 台设备批量设置标签`,
    batchModalRenameTitle: (n) => `为 ${n} 台设备批量顺序命名`,
    batchRenameTemplateLabel: "命名模板（使用 {n} 代表递增序号）",
    batchRenameTemplatePlaceholder: "例如：客厅射灯{n} 或 客厅射灯 {n}",
    batchRenameStartLabel: "起始序号",
    batchRenameUpdateIds: "同步规范英文实体 ID（全局防碰撞）",
    batchRenamePreviewTitle: (n) => `变更预览（${n} 台）`,
    batchLabelTargetLabel: "标签作用层级",
    batchLabelTargetEntity: "主控实体（推荐 · 自动跳过常供电与隐藏项）",
    batchLabelTargetDevice: "设备本身（该设备全部子实体将继承）",
    batchLabelModeAdd: "追加标签",
    batchLabelModeRemove: "移除标签",
    batchApplyBtn: "确认应用",
    batchDoneToast: (n) => `已批量更新 ${n} 台设备`,
    unassignedArea: "未分房",
    unassignedFloor: "未分楼层",
    hubBridgeBadge: "网桥/中枢",
    offlineBadge: "离线",
    lowBatBadge: (v) => `电量 ${v}%`,
    edit: "编辑",
    flashLight: (s) => `亮 ${s}s`,
    flashing: "复原",
    holdLightOn: "常亮定位",
    holdingLight: "取消常亮",
    lightHeldToast: "已保持常亮定位，保存、跳过或关窗后自动复原",
    skipFlashNext: "跳过并闪下一盏",
    jogCover: "微动",
    identify: "识别",
    pressButton: "触发",
    catchSwitchBtn: "按键认亲",
    catchSwitchStarted: "请直接按一下墙壁开关或无线按键，系统将立即置顶定位",
    testSwitch: (s = 3) => `试切 ${s}s`,
    editorSwitchListenHint: "提示：直接按一下物理开关或按键，下方对应通道会自动高亮定位，无需猜测左/中/右键",
    justTriggered: (detail) => (detail ? `刚刚触发 · ${detail}` : "刚刚触发"),
    noDevices: "当前筛选条件下没有设备",
    loading: "正在读取 Home Assistant 注册表…",
    loadError: "读取注册表失败",
    editorRoom: "归属房间",
    editorDevice: "设备信息",
    deviceNameLabel: "设备名称",
    deviceNamePlaceholder: "例如：书房吊柜灯带 / 客厅射灯 1",
    prependAreaBtn: "加房间前缀",
    areaPrefixFixBtn: (oldA, newA) => `前缀「${oldA}」→「${newA}」`,
    areaPrefixFixedToast: "已替换为当前房间前缀",
    deviceLabelsLabel: "设备级标签",
    deviceLabelsHint: "提示：策略类标签（如离家必关 / 常供电勿关）建议打在下方具体实体上，避免误控多路或多功能设备",
    editorEntities: "实体配置",
    guardAllRelaysBtn: (n) => `一键保护全部继电器 (${n})`,
    guardAllRelaysApplied: (n) => `已将 ${n} 路继电器全部设为常供电保护（隐藏 + 关语音 + 防误关）`,
    entityFilterAll: "全部",
    entityFilterCore: "核心控制",
    entityFilterEvents: "按键事件",
    entityFilterSensors: "传感/调节",
    entityFilterHidden: "已隐藏",
    entitySearchPlaceholder: "筛选本设备实体名或 ID…",
    hideNonCoreBtn: (n) => `一键隐藏非核心实体 (${n})`,
    hideNonCoreApplied: (n) => `已将 ${n} 个低频调节/诊断实体设为隐藏（保存生效）`,
    quickKeyLeft: "左键",
    quickKeyCenter: "中键",
    quickKeyRight: "右键",
    quickKeySingle: "单键",
    disableDeviceBtn: "停用设备",
    confirmDisableDeviceTitle: "停用此设备？",
    confirmDisableDeviceBody: (name) =>
      `确定停用「${name}」并将其移出当前房间吗？\n\n适用于清理跨网关迁移遗留的离线幽灵设备或冗余虚拟实体，操作可随时通过「撤销」恢复。`,
    disableDeviceOk: "确认停用",
    deviceDisabledToast: "已停用设备并移出房间，支持随时撤销",
    areaTempSensorLabel: "默认温度传感器（可选）",
    areaHumSensorLabel: "默认湿度传感器（可选）",
    noSensorOption: "不指定",
    editorQuickAssistLabel: "主实体语音助手暴露",
    editorQuickLabelsLabel: "主实体标签",
    expandAdvanced: "展开进阶设置（实体 ID / 口语别名 / 全部实体）",
    collapseAdvanced: "收起进阶设置",
    smartBannerTitle: "已智能预填",
    smartRestoreBtn: "还原原值",
    smartRestoredToast: "已还原为设备原始配置",
    aiSuggestBtn: "AI 建议",
    aiLoading: "AI 思考中…",
    aiModalTitle: "AI 润色建议预览",
    aiAgentLabel: "对话助手（AI 引擎）",
    aiAgentBuiltInTag: "内置规则（非大模型）",
    aiNoAgentHint: "未发现外部大模型助手，请在系统设置中添加 OpenAI / Gemini / Ollama 等对话集成后使用",
    aiNoChanges: "AI 认为当前设备命名与标签已足够规范，无需改动",
    aiApplySelected: (n) => `应用选中 (${n})`,
    aiAppliedDraftToast: "已将 AI 建议填入当前草稿，检查后点击保存",
    aiAppliedBatchToast: (n) => `已应用 ${n} 台设备的 AI 润色方案`,
    aiErrorPrefix: "AI 调用失败",
    strategySmart: "智能英文",
    strategyKeep: "保留原 ID",
    strategyManual: "手动修改",
    lockedBanner: "已整理设备：为防自动化和仪表盘断链，实体 ID 已默认锁定",
    unlockBtn: "解锁修改",
    autoHideIdentify: "保存时自动隐藏设备识别按键",
    autoHideIdentifyCount: (n) => `保存时自动隐藏设备识别按键（共 ${n} 个）`,
    showIdentifyEntities: (n) => `查看设备识别按键 / 诊断确认 (${n})`,
    hideIdentifyEntities: "收起设备识别按键",
    singlePrimaryHint: "单功能主实体：名称留空即可继承设备名，避免重复后缀",
    entityNameLabel: "实体名称",
    entityNamePlaceholderSingle: "留空 = 自动继承设备名",
    entityNamePlaceholderMulti: "简洁角色名，如：照明 / 暖风 / 左键",
    entityIdLabel: "实体 ID",
    aliasesLabel: "口语别名（逗号分隔）",
    aliasesPlaceholder: "如：书房灯带, 吊柜灯带",
    assistExpose: "语音助手暴露",
    hiddenToggle: "隐藏实体",
    alwaysOnGuard: "常供电保护",
    alwaysOnApplied: "已设为常供电保护：已隐藏 + 关闭语音暴露 + 自动打标",
    alwaysOnNoLabel: "已隐藏并关闭语音暴露（尚未建「常供电」标签，可点击管理补充）",
    showDisabled: (n) => `查看已停用实体 (${n})`,
    hideDisabled: "收起已停用实体",
    cancel: "取消",
    close: "关闭",
    save: "保存",
    saveNext: "保存并下一台",
    saveFlashNext: "保存并闪下一盏",
    saving: "保存中…",
    savedToast: "已保存到 Home Assistant",
    saveErrorToast: "保存失败",
    noNextDevice: "当前列表已全部整理完毕",
    noNextLight: "当前列表已无下一盏待整理灯具",
    confirmSwitchTitle: "开关断电安全确认",
    confirmSwitchBody: (name, eid, s = 3) =>
      `即将临时翻转「${name}」（${eid}）并在 ${s} 秒后自动复原。\n\n请确认该回路未连接路由器、NAS、网关或常供电智能灯，避免误断电。`,
    confirmSwitchOk: (s = 3) => `确认安全，试切 ${s} 秒`,
    confirmSwitchSkipSession: "本次会话不再重复确认（仍会在试切后自动复原）",
    confirmUnlockTitle: "解锁修改实体 ID？",
    confirmUnlockBody:
      "该设备此前已完成整理。修改实体 ID 不会自动同步更新现有自动化、脚本或仪表盘引用。\n\n确定解锁修改吗？",
    confirmUnlockOk: "确认解锁",
    createAreaTitle: "新建房间",
    areaNameLabel: "房间名称 *",
    areaNamePlaceholder: "例如：书房 / 客厅",
    areaIconLabel: "房间图标（可选）",
    areaIconPlaceholder: "例如：mdi:sofa",
    areaAliasesLabel: "口语别名（逗号分隔，可选）",
    areaAliasesPlaceholder: "例如：大厅, 会客厅",
    areaLabelsLabel: "区域标签（可选）",
    createBtn: "创建",
    updateBtn: "保存修改",
    areaCreated: "房间已创建",
    createLabelTitle: "新建标签",
    labelNameLabel: "标签名称 *",
    labelNamePlaceholder: "例如：常供电勿关 / 离家必关",
    labelColorLabel: "标签颜色",
    labelIconLabel: "标签图标（可选）",
    labelIconPlaceholder: "例如：mdi:tag",
    labelDescLabel: "备注说明（可选）",
    labelDescPlaceholder: "例如：用于区分常通电继电器",
    labelCreated: "标签已创建",
    exportTitle: "设备台账同步（YAML 导出 / 导入）",
    exportScopeAll: "当前可见设备",
    exportScopeDone: "仅已整理设备",
    copyYaml: "复制配置",
    downloadYaml: "下载文件",
    importPastePlaceholder: "在此粘贴之前导出的设备配置文件（YAML），或点击上方上传文件…",
    importUploadBtn: "上传配置文件",
    importParseBtn: "解析并比对差异",
    importNoDiff: "导入内容与当前注册表完全一致，无需变更",
    importUnmatched: (n) => `有 ${n} 台配置中的设备未在当前系统中匹配到（已自动跳过）`,
    importDiffCount: (n) => `${n} 项变更`,
    importEntityIdWarn: "包含实体 ID 变更（默认锁定，防自动化断链）",
    importAllowEntityId: "允许改实体 ID",
    importLockEntityId: "锁定实体 ID",
    importApplyBtn: (n) => `回写选中项 (${n})`,
    importDoneToast: (n) => `已回写 ${n} 台设备配置，支持随时撤销`,
    copiedToast: "已复制到剪贴板",
    copyFailedToast: "复制失败，请手动选择复制",
    identifySent: "已发送设备识别信号",
    identifySentSwitch: "已发送识别信号（多数墙壁/无线开关硬件不响应此信号；如无反应请直接按物理按键配合「按键认亲」或使用「试切」）",
    coverJogged: "窗帘已微动，4 秒后自动复原",
    coverOpenStop: "位置未知：已短动 2.5 秒并停止",
    lightFlashing: (s) => `已点亮/闪烁，${s} 秒后复原`,
    lightRestored: "已复原设备状态",
    switchTested: (s = 3) => `已安全试切，${s} 秒后自动复原`,
    unknownModel: "未标注型号",
    unknownIntegration: "其他集成",
    requiredField: "请填写必填项",
    ariaSelect: "选择设备",
    ariaClose: "关闭弹窗",
    ariaMenu: "展开菜单",
    stateOnShort: "开",
    stateOffShort: "关",
  },
  en: {
    appTitle: "Quick Onboard",
    liveListen: "Live Catch",
    liveListening: "Listening",
    liveHint: "Live Catch active — press a wireless button, flip a cube, or trigger a sensor to pin it here",
    liveCatchError: "Failed to start Live Catch",
    editNow: "Edit",
    clearLive: "Clear",
    walkMode: "Room Walk",
    walkModeActive: (name) => `Walk: ${name}`,
    walkBannerHint: (name, done, total) =>
      `Locked to "${name}" — opening unorganized devices auto-assigns area & next number (${done}/${total} done here)`,
    walkSelectRoom: "Pick target room for Room Walk",
    walkExit: "Exit Walk",
    auditBtn: "Audit",
    auditTitle: "Smart Health Audit",
    auditClean: "All clear! Your device registry looks clean and healthy.",
    auditSummary: (total) => `Found ${total} item(s) to optimize or review`,
    auditFixBtn: (n) => `Auto-Fix (${n})`,
    auditFixUndoLabel: (n) => `Audit Auto-Fix (${n})`,
    auditLocateBtn: "Inspect",
    auditFixedToast: (n) => `Fixed ${n} item(s) — undoable anytime`,
    auditRuleIdentify: "Unhidden Identify Buttons",
    auditRuleIdentifyDesc: "Hide Identify buttons and disable Assist exposure after onboarding to keep dashboards clean",
    auditRuleDuplicate: "Duplicate Device Names",
    auditRuleDuplicateDesc: "Identical names confuse voice assistants and automations; add position or number suffixes",
    auditRuleAssist: "Risky or Diagnostic Entities Exposed to Assist",
    auditRuleAssistDesc: "Always-on guard relays, battery/diagnostic sensors, or hidden entities should not be exposed",
    auditRuleRedundant: "Redundant Entity Name Suffixes",
    auditRuleRedundantDesc: "Single-primary entities still carry generic names like Lightbulb/Switch; blank them to inherit cleanly",
    auditRuleOffline: "Offline / Stale Ghost Devices",
    auditRuleOfflineDesc: "Primary entities are unavailable or stuck unknown (e.g., ghost switches left after hub migration) — inspect or disable",
    auditRuleLowBattery: "Low Battery (<20%)",
    auditRuleLowBatteryDesc: "Battery level is low and may need replacement soon",
    auditRuleUnprotectedRelay: "Always-On Relay Guard Conflict / Unhidden",
    auditRuleUnprotectedRelayDesc: "Protected relay carries conflicting Auto-Off labels or remains visible — Auto-Fix strips Auto-Off, hides it, and disables Assist",
    auditRuleAreaMismatch: "Area Name Prefix Mismatch",
    auditRuleAreaMismatchDesc: "Device name starts with a different area's name than the area it is assigned to",
    auditAreaMismatchChip: (name, area) => `${name} (in ${area})`,
    undoBtn: "Undo",
    undoWithCount: (n) => `Undo (${n})`,
    undoSuccess: (label) => `Undone: ${label}`,
    undoFail: "Undo failed",
    manageBtn: "Manage",
    manageTitle: "Manage Areas & Labels",
    manageAreasTab: "Areas",
    manageLabelsTab: "Labels",
    manageDeviceCount: (n) => `${n} device(s)`,
    floorLabel: "Floor (optional)",
    noFloor: "No Floor",
    editAreaTitle: "Edit Area",
    editLabelTitle: "Edit Label",
    areaUpdated: "Area updated",
    areaDeleted: "Area deleted",
    labelUpdated: "Label updated",
    labelDeleted: "Label deleted",
    confirmDeleteAreaTitle: "Delete Area?",
    confirmDeleteAreaBody: (name, count) =>
      `Delete area "${name}"?\n\n${count} device(s) are currently assigned here and will become unassigned.`,
    confirmDeleteLabelTitle: "Delete Label?",
    confirmDeleteLabelBody: (name, count) =>
      `Delete label "${name}"?\n\n${count} device(s)/entity(ies) currently use this label and will have it removed.`,
    deleteBtn: "Delete",
    newArea: "New Area",
    newLabel: "New Label",
    yamlSyncBtn: "YAML",
    yamlSyncUndoLabel: (n) => `YAML Sync (${n})`,
    exportYaml: "Export YAML",
    importYaml: "Import Sync",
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
    allHubs: "All Parent Hubs / Bridges",
    allModels: "All Models",
    sortDefault: "Default (Needs Setup First)",
    sortUnassignedFirst: "Unassigned & Default First",
    sortNameAsc: "Name A→Z",
    groupNone: "No Grouping",
    groupByRoom: "Group by Area / Floor",
    groupByModel: "Group by Model",
    hideVirtual: "Hide virtual",
    batchSelectBtn: "Select",
    batchSelectAll: "Select Visible",
    batchSelectGroup: "Select Group",
    batchClear: "Clear",
    batchSelectedCount: (n) => `${n} selected`,
    batchAreaBtn: "Set Area",
    batchLabelBtn: "Labels",
    batchRenameBtn: "Batch Rename",
    batchAssistOnBtn: "Assist ON",
    batchAssistOffBtn: "Assist OFF",
    batchHideIdentifyBtn: "Hide Identify",
    batchAiPolishBtn: "AI Polish",
    batchModalAreaTitle: (n) => `Assign Area to ${n} Device(s)`,
    batchModalLabelTitle: (n) => `Update Labels for ${n} Device(s)`,
    batchModalRenameTitle: (n) => `Sequential Rename for ${n} Device(s)`,
    batchRenameTemplateLabel: "Name Template (use {n} for sequence number)",
    batchRenameTemplatePlaceholder: "e.g., Living Room Spot {n}",
    batchRenameStartLabel: "Start Number",
    batchRenameUpdateIds: "Also update smart ASCII entity IDs (collision-safe)",
    batchRenamePreviewTitle: (n) => `Preview (${n} devices)`,
    batchLabelTargetLabel: "Apply Labels To",
    batchLabelTargetEntity: "Primary Entities (Recommended · skips protected/hidden)",
    batchLabelTargetDevice: "Device Level (inherited by all child entities)",
    batchLabelModeAdd: "Add Labels",
    batchLabelModeRemove: "Remove Labels",
    batchApplyBtn: "Apply",
    batchDoneToast: (n) => `Updated ${n} device(s)`,
    unassignedArea: "No Area",
    unassignedFloor: "Other Areas",
    hubBridgeBadge: "Hub / Bridge",
    offlineBadge: "Offline",
    lowBatBadge: (v) => `Bat ${v}%`,
    edit: "Edit",
    flashLight: (s) => `Flash ${s}s`,
    flashing: "Restore",
    holdLightOn: "Hold ON",
    holdingLight: "Release",
    lightHeldToast: "Light held ON — auto-restores on save, skip, or close",
    skipFlashNext: "Skip & Flash Next",
    jogCover: "Jog",
    identify: "Identify",
    pressButton: "Press",
    catchSwitchBtn: "Press to Find",
    catchSwitchStarted: "Press the physical switch or button now — it will pop to the top immediately",
    testSwitch: (s = 3) => `Test ${s}s`,
    editorSwitchListenHint: "Tip: Press any physical key on this switch/remote — the matching channel below will highlight automatically",
    justTriggered: (detail) => (detail ? `Triggered · ${detail}` : "Just Triggered"),
    noDevices: "No devices match your filters",
    loading: "Loading Home Assistant registries…",
    loadError: "Failed to load registries",
    editorRoom: "Area",
    editorDevice: "Device",
    deviceNameLabel: "Device Name",
    deviceNamePlaceholder: "e.g., Study Cabinet Strip / Living Room Spot 1",
    prependAreaBtn: "Prefix Area",
    areaPrefixFixBtn: (oldA, newA) => `"${oldA}" → "${newA}"`,
    areaPrefixFixedToast: "Updated area prefix",
    deviceLabelsLabel: "Device-Level Labels",
    deviceLabelsHint: "Tip: Apply policy labels (Away Off / Always-On Guard) to specific entities below on multi-entity devices",
    editorEntities: "Entities",
    guardAllRelaysBtn: (n) => `Protect All Relays (${n})`,
    guardAllRelaysApplied: (n) => `Protected ${n} relay(s): hidden + Assist OFF + Always-On Guard`,
    entityFilterAll: "All",
    entityFilterCore: "Core",
    entityFilterEvents: "Buttons",
    entityFilterSensors: "Sensors/Config",
    entityFilterHidden: "Hidden",
    entitySearchPlaceholder: "Filter entities in this device…",
    hideNonCoreBtn: (n) => `Hide Non-Core (${n})`,
    hideNonCoreApplied: (n) => `Marked ${n} secondary/diagnostic entity(ies) hidden (Save to apply)`,
    quickKeyLeft: "Left",
    quickKeyCenter: "Center",
    quickKeyRight: "Right",
    quickKeySingle: "Single",
    disableDeviceBtn: "Disable Device",
    confirmDisableDeviceTitle: "Disable This Device?",
    confirmDisableDeviceBody: (name) =>
      `Disable "${name}" and remove it from its area?\n\nUseful for ghost devices left after hub migration or redundant virtual entities. Undoable anytime.`,
    disableDeviceOk: "Disable",
    deviceDisabledToast: "Device disabled & unassigned — undoable anytime",
    areaTempSensorLabel: "Default Temperature Sensor (optional)",
    areaHumSensorLabel: "Default Humidity Sensor (optional)",
    noSensorOption: "None",
    editorQuickAssistLabel: "Primary Entity Assist Voice/AI",
    editorQuickLabelsLabel: "Primary Entity Labels",
    expandAdvanced: "Show Advanced (entity_id / aliases / all entities)",
    collapseAdvanced: "Hide Advanced",
    smartBannerTitle: "Smart Pre-filled",
    smartRestoreBtn: "Revert",
    smartRestoredToast: "Reverted to original device values",
    aiSuggestBtn: "AI Suggest",
    aiLoading: "Thinking…",
    aiModalTitle: "AI Suggestion Diff Preview",
    aiAgentLabel: "Conversation Agent",
    aiAgentBuiltInTag: "Built-in (non-LLM)",
    aiNoAgentHint: "No LLM Conversation Agent found. Configure OpenAI, Gemini, Anthropic, or Ollama in HA Settings first.",
    aiNoChanges: "AI considers the current naming and labels already well organized.",
    aiApplySelected: (n) => `Apply Selected (${n})`,
    aiAppliedDraftToast: "Applied AI suggestion to draft — review and Save",
    aiAppliedBatchToast: (n) => `Applied AI suggestions to ${n} device(s)`,
    aiErrorPrefix: "AI request failed",
    strategySmart: "Smart Slug",
    strategyKeep: "Keep ID",
    strategyManual: "Manual",
    lockedBanner: "Organized device: entity_id locked to prevent breaking automations or dashboards",
    unlockBtn: "Unlock",
    autoHideIdentify: "Auto-hide Identify button(s) on save",
    autoHideIdentifyCount: (n) => `Auto-hide Identify button(s) on save (${n})`,
    showIdentifyEntities: (n) => `Show Identify / diagnostic button(s) (${n})`,
    hideIdentifyEntities: "Hide Identify button(s)",
    singlePrimaryHint: "Single primary entity: leave name blank to inherit device name cleanly",
    entityNameLabel: "Entity Name",
    entityNamePlaceholderSingle: "Blank = inherit device name",
    entityNamePlaceholderMulti: "Short role, e.g., Light / Heater / Left",
    entityIdLabel: "Entity ID",
    aliasesLabel: "Voice Aliases (comma-separated)",
    aliasesPlaceholder: "e.g., Study Strip, Desk Light",
    assistExpose: "Assist Voice/AI",
    hiddenToggle: "Hidden",
    alwaysOnGuard: "Always-On Guard",
    alwaysOnApplied: "Applied: Hidden + Assist OFF + protection label matched",
    alwaysOnNoLabel: "Hidden & Assist OFF (create an 'Always-On' label anytime via Manage)",
    showDisabled: (n) => `Show disabled entities (${n})`,
    hideDisabled: "Hide disabled entities",
    cancel: "Cancel",
    close: "Close",
    save: "Save",
    saveNext: "Save & Next",
    saveFlashNext: "Save & Flash Next",
    saving: "Saving…",
    savedToast: "Saved to Home Assistant",
    saveErrorToast: "Save failed",
    noNextDevice: "All devices in current list are organized",
    noNextLight: "No more unorganized lights in current list",
    confirmSwitchTitle: "Power Cut Safety Check",
    confirmSwitchBody: (name, eid, s = 3) =>
      `About to toggle "${name}" (${eid}) and restore it after ${s} seconds.\n\nConfirm this circuit is NOT powering a router, NAS, hub, or smart light.`,
    confirmSwitchOk: (s = 3) => `Confirmed Safe, Test ${s}s`,
    confirmSwitchSkipSession: "Skip confirmation for this session (still auto-restores)",
    confirmUnlockTitle: "Unlock Entity ID?",
    confirmUnlockBody:
      "This device is already organized. Renaming an entity_id will NOT automatically update existing automations, scripts, or dashboards.\n\nUnlock editing anyway?",
    confirmUnlockOk: "Unlock Anyway",
    createAreaTitle: "New Area",
    areaNameLabel: "Area Name *",
    areaNamePlaceholder: "e.g., Study / Living Room",
    areaIconLabel: "Area Icon (optional)",
    areaIconPlaceholder: "e.g., mdi:sofa",
    areaAliasesLabel: "Aliases (comma-separated, optional)",
    areaAliasesPlaceholder: "e.g., Study, Office",
    areaLabelsLabel: "Area Labels (optional)",
    createBtn: "Create",
    updateBtn: "Save Changes",
    areaCreated: "Area created",
    createLabelTitle: "New Label",
    labelNameLabel: "Label Name *",
    labelNamePlaceholder: "e.g., Always-On Guard / Away Off",
    labelColorLabel: "Color",
    labelIconLabel: "Label Icon (optional)",
    labelIconPlaceholder: "e.g., mdi:tag",
    labelDescLabel: "Description (optional)",
    labelDescPlaceholder: "e.g., Protect always-on relays",
    labelCreated: "Label created",
    exportTitle: "YAML Inventory Sync (Export / Import)",
    exportScopeAll: "Current visible",
    exportScopeDone: "Organized only",
    copyYaml: "Copy YAML",
    downloadYaml: "Download",
    importPastePlaceholder: "Paste previously exported devices.yaml here, or upload a file above…",
    importUploadBtn: "Upload YAML",
    importParseBtn: "Parse & Compare Diff",
    importNoDiff: "YAML matches your current Home Assistant registries — no changes needed",
    importUnmatched: (n) => `${n} YAML device(s) did not match current HA devices (skipped)`,
    importDiffCount: (n) => `${n} change(s)`,
    importEntityIdWarn: "Includes entity_id rename (locked by default to protect automations)",
    importAllowEntityId: "Allow entity_id rename",
    importLockEntityId: "Lock entity_id",
    importApplyBtn: (n) => `Write Selected (${n})`,
    importDoneToast: (n) => `Synced ${n} device(s) from YAML — undoable anytime`,
    copiedToast: "Copied to clipboard",
    copyFailedToast: "Copy failed — please copy manually",
    identifySent: "Identify signal sent",
    identifySentSwitch: "Identify sent (most wall/wireless switches ignore hardware Identify — press the physical key with 'Press to Find' or use 'Test')",
    coverJogged: "Cover jogged — restoring in 4s",
    coverOpenStop: "Position unknown: nudged 2.5s and stopped",
    lightFlashing: (s) => `Flashing light — auto-restoring in ${s}s`,
    lightRestored: "Restored original state",
    switchTested: (s = 3) => `Switch toggled — restoring in ${s}s`,
    unknownModel: "Unknown Model",
    unknownIntegration: "Other",
    requiredField: "Please fill in required fields",
    ariaSelect: "Select device",
    ariaClose: "Close dialog",
    ariaMenu: "Toggle menu",
    stateOnShort: "ON",
    stateOffShort: "OFF",
  },
};
