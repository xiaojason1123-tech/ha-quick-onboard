/**
 * Quick Onboard — Core constants, SVG icon set, and pure entity/device helpers.
 */

export const PANEL_VERSION = "0.2.0";

export const VIRTUAL_INTEGRATIONS = new Set([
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

export const GENERIC_NAME_PATTERNS = [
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

export const ALWAYS_ON_LABEL_RE =
  /(常供电|勿关|常通电|保护|防误关|always[_\s-]?on|keep[_\s-]?on|relay[_\s-]?guard|do[_\s-]?not[_\s-]?turn[_\s-]?off|chang_gong_dian)/i;

export const AUTO_OFF_LABEL_RE =
  /(离家|睡眠|全关|必关|away[_\s-]?off|sleep[_\s-]?off|auto[_\s-]?off|turn[_\s-]?off|chi_jia_bi_guan|shui_mian_bi_guan)/i;

export const HA_COLOR_MAP = {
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

export const LABEL_COLOR_CHOICES = [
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

// Crisp inline monochrome SVG icon set (24px viewBox)
export const ICONS = {
  menu: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>`,
  bolt: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/></svg>`,
  radio: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.48M7.76 16.24a6 6 0 0 1 0-8.48M19.07 4.93a10 10 0 0 1 0 14.14M4.93 19.07a10 10 0 0 1 0-14.14"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`,
  download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>`,
  upload: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg>`,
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
  sparkles: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z"/><path d="M5 3v4M3 5h4M19 17v4M17 19h4"/></svg>`,
  walk: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/></svg>`,
  undo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>`,
  health: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>`,
  checkSquare: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="m9 12 2 2 4-4"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>`,
  chevronDown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`,
  chevronUp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>`,
  floor: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 2 9 4.5-9 4.5-9-4.5L12 2Z"/><path d="m3 12 9 4.5 9-4.5M3 17.5 12 22l9-4.5"/></svg>`,
  // Device category icons
  catLight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V17h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2Z"/></svg>`,
  catSwitch: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M9 8h6M9 16h6M12 8v8"/></svg>`,
  catClimate: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0Z"/></svg>`,
  catSensor: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"/><path d="M6.34 15.66a8 8 0 1 1 11.32 0"/><path d="M9.17 12.83a4 4 0 1 1 5.66 0"/><path d="M12 12v8"/></svg>`,
  catRemote: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="5" width="14" height="14" rx="3"/><circle cx="12" cy="12" r="2.5"/></svg>`,
  catFan: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2"/><path d="M12 10a4 4 0 0 1 4-6 4 4 0 0 1-4 6Zm2 2a4 4 0 0 1 6 4 4 4 0 0 1-6-4Zm-2 2a4 4 0 0 1-4 6 4 4 0 0 1 4-6Zm-2-2a4 4 0 0 1-6-4 4 4 0 0 1 6 4Z"/></svg>`,
  catDevice: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="12" cy="12" r="3"/></svg>`,
};

export function icon(name, cls = "qo-ic") {
  return `<span class="${cls}" aria-hidden="true">${ICONS[name] || ""}</span>`;
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function getDomain(entityId) {
  const idx = String(entityId || "").indexOf(".");
  return idx > 0 ? entityId.slice(0, idx) : "";
}

export function getObjectId(entityId) {
  const idx = String(entityId || "").indexOf(".");
  return idx > 0 ? entityId.slice(idx + 1) : String(entityId || "");
}

export function resolveColor(color) {
  if (!color) return "#64748b";
  if (color.startsWith("#") || color.startsWith("rgb") || color.startsWith("var(")) {
    return color;
  }
  return HA_COLOR_MAP[color] || "#64748b";
}

export function isIdentifyEntity(entity) {
  if (!entity) return false;
  if (getDomain(entity.entity_id) !== "button") return false;
  const raw = `${entity.entity_id} ${entity.original_name || ""} ${entity.name || ""}`;
  return /identify/i.test(raw);
}

export function isPrimaryControllable(entity) {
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

export function isGenericDeviceName(name) {
  const trimmed = String(name || "").trim();
  if (!trimmed) return true;
  return GENERIC_NAME_PATTERNS.some((re) => re.test(trimmed));
}

/**
 * Determine a clean visual category for a device based on its active entities.
 * Returns { key, iconName, cssClass }
 */
export function getDeviceCategory(entities) {
  const active = (entities || []).filter((e) => !e.disabled_by && !isIdentifyEntity(e));
  const domains = new Set(active.map((e) => getDomain(e.entity_id)));

  if (domains.has("climate")) return { key: "climate", iconName: "catClimate", cssClass: "cat-climate" };
  if (domains.has("cover")) return { key: "cover", iconName: "cover", cssClass: "cat-cover" };
  if (domains.has("light")) return { key: "light", iconName: "catLight", cssClass: "cat-light" };
  if (domains.has("switch")) return { key: "switch", iconName: "catSwitch", cssClass: "cat-switch" };
  if (domains.has("lock")) return { key: "lock", iconName: "lock", cssClass: "cat-lock" };
  if (domains.has("fan")) return { key: "fan", iconName: "catFan", cssClass: "cat-fan" };
  if (domains.has("event")) return { key: "remote", iconName: "catRemote", cssClass: "cat-remote" };
  if (domains.has("binary_sensor") || domains.has("sensor")) {
    return { key: "sensor", iconName: "catSensor", cssClass: "cat-sensor" };
  }
  return { key: "device", iconName: "catDevice", cssClass: "cat-device" };
}
