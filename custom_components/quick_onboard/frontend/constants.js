/**
 * Quick Onboard — Core constants, SVG icon set, and pure entity/device helpers.
 */

export const PANEL_VERSION = "0.3.0";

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
  "workday",
  "go2rtc",
  "thread",
  "mcp_server",
  "google_generative_ai_conversation",
  "google_translate",
  "tts",
  "stt",
  "conversation",
  "openai_conversation",
  "anthropic",
  "ollama",
  "switch_as_x",
  "group",
]);

export const GENERIC_NAME_PATTERNS = [
  /^light(bulb)?(\s*\d*)?$/i,
  /^(spot|down)light(\s*\d*)?$/i,
  /^dimmer(\s*\d*)?$/i,
  /^wall\s*switch(\s*\d*)?$/i,
  /^smart\s*(switch|plug|outlet|bulb|lamp|curtain|light|panel)(\s*\d*)?$/i,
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
  // State, switch on/off, button & UI action icons
  toggleOn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="6"/><circle cx="16" cy="12" r="3" fill="currentColor"/></svg>`,
  toggleOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="6"/><circle cx="8" cy="12" r="3"/></svg>`,
  power: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v10"/><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/></svg>`,
  bulbOn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 22h4M12 6a5 5 0 0 0-3 9c.5.4.8 1 .8 1.6V17h4.4v-.4c0-.6.3-1.2.8-1.6a5 5 0 0 0-3-9Z"/><path d="M12 2v1.5M4.9 4.9l1.1 1.1M19.1 4.9 18 6M2 11h1.5M20.5 11H22"/></svg>`,
  buttonPress: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4" fill="currentColor" fill-opacity="0.25"/></svg>`,
  wifiOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 2l20 20"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M5 12.859a10 10 0 0 1 5.17-2.69"/><path d="M19 12.859a10 10 0 0 0-2.007-1.523"/><path d="M2 8.82a15 15 0 0 1 4.177-2.643"/><path d="M22 8.82a15 15 0 0 0-11.288-3.764"/><path d="M12 20h.01"/></svg>`,
  batteryLow: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="16" height="10" rx="2"/><path d="M22 11v2"/><path d="M6 10v4"/></svg>`,
  battery: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="16" height="10" rx="2"/><path d="M22 11v2"/><path d="M6 10v4M10 10v4M14 10v4"/></svg>`,
  flame: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22c4 0 7-3 7-7 0-3.5-2.5-6.5-4.5-9-.4 2-1.5 3-2.5 3 0-3-1.5-5.5-3-7-1 3-4 6-4 11 0 5 3 9 7 9Z"/></svg>`,
  snowflake: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93 4.93 19.07"/></svg>`,
  micOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 2l20 20"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><path d="M12 19v3M8 22h8"/></svg>`,
  eye: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>`,
  globe: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z"/></svg>`,
  arrowRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 5l7 7-7 7"/></svg>`,
  checkCircle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
  grid: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`,
  info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/></svg>`,
  wrench: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z"/></svg>`,
  hash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/></svg>`,
  message: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"/></svg>`,
  fileCode: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="m10 13-2 2 2 2M14 13l2 2-2 2"/></svg>`,
  binaryOn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4" fill="currentColor"/></svg>`,
  binaryOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/></svg>`,
  list: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>`,
  // Device & entity category icons
  catLight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V17h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2Z"/></svg>`,
  catSwitch: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M9 8h6M9 16h6M12 8v8"/></svg>`,
  catClimate: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0Z"/></svg>`,
  catSensor: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"/><path d="M6.34 15.66a8 8 0 1 1 11.32 0"/><path d="M9.17 12.83a4 4 0 1 1 5.66 0"/><path d="M12 12v8"/></svg>`,
  catBinary: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="7" height="16" rx="2"/><rect x="14" y="4" width="7" height="16" rx="2"/><path d="M10 12h4"/></svg>`,
  catRemote: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="5" width="14" height="14" rx="3"/><circle cx="12" cy="12" r="2.5"/></svg>`,
  catFan: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2"/><path d="M12 10a4 4 0 0 1 4-6 4 4 0 0 1-4 6Zm2 2a4 4 0 0 1 6 4 4 4 0 0 1-6-4Zm-2 2a4 4 0 0 1-4 6 4 4 0 0 1 4-6Zm-2-2a4 4 0 0 1-6-4 4 4 0 0 1 6 4Z"/></svg>`,
  catVacuum: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v3"/></svg>`,
  catMedia: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><polygon points="10 9 15 12 10 15 10 9" fill="currentColor"/></svg>`,
  catCamera: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 7 16 12l7 5V7Z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>`,
  catDevice: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="12" cy="12" r="3"/></svg>`,
  // v0.3.0 workflow icons
  pin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>`,
  skip: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/></svg>`,
  ban: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m4.93 4.93 14.14 14.14"/></svg>`,
  hub: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="14" width="16" height="6" rx="2"/><path d="M8 17h.01M12 17h.01M16 17h.01M12 14V8"/><path d="M8.5 8.5a5 5 0 0 1 7 0"/><path d="M5.5 5.5a9 9 0 0 1 13 0"/></svg>`,
  rename: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2"/><path d="M12 4v16"/><path d="M9 20h6"/></svg>`,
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

export const CORE_CONTROLLABLE_DOMAINS = [
  "light",
  "cover",
  "climate",
  "water_heater",
  "humidifier",
  "switch",
  "fan",
  "lock",
  "vacuum",
  "media_player",
];

export const SECONDARY_PRIMARY_DOMAINS = [
  "event",
  "binary_sensor",
  "sensor",
];

function resolveStateObj(entity, statesOrState) {
  if (!statesOrState || typeof statesOrState !== "object") return null;
  if ("attributes" in statesOrState || "state" in statesOrState) return statesOrState;
  const eid = entity?.entity_id || entity?.origEntityId;
  return eid ? statesOrState[eid] || null : null;
}

export function isIdentifyEntity(entity, statesOrState = null) {
  if (!entity) return false;
  if (entity.isIdentify === true) return true;
  const eid = entity.entity_id || entity.origEntityId || "";
  if (getDomain(eid) !== "button") return false;

  const stateObj = resolveStateObj(entity, statesOrState);
  const dc =
    entity.device_class ||
    entity.original_device_class ||
    stateObj?.attributes?.device_class ||
    "";
  if (dc === "identify") return true;
  if (dc && dc !== "identify") return false;
  if (entity.translation_key === "identify") return true;

  const origName = String(entity.original_name ?? entity.originalName ?? "").trim();
  const raw = `${eid} ${origName} ${entity.name || ""}`;
  if (/identify/i.test(raw)) return true;

  const objId = getObjectId(eid);
  const localizedIdentifyName = /^(确认|识别)(\s*[\(（]\d+[\)）]|\s*\d+)?$/.test(origName);
  const localizedSlug = /(^|_)que_ren(_\d+)?$/i.test(objId);
  const category = entity.entity_category ?? entity.entityCategory;
  const hasCategoryField =
    Object.prototype.hasOwnProperty.call(entity, "entity_category") ||
    Object.prototype.hasOwnProperty.call(entity, "entityCategory");

  if (category === "diagnostic" && (localizedIdentifyName || localizedSlug)) {
    return true;
  }
  if (
    localizedIdentifyName &&
    (!hasCategoryField ||
      localizedSlug ||
      entity.platform === "matter" ||
      entity.platform === "homekit_controller")
  ) {
    return true;
  }
  return false;
}

export function isDiagnosticEntity(entity, statesOrState = null) {
  if (!entity) return false;
  if (isIdentifyEntity(entity, statesOrState)) return true;
  const category = entity.entity_category ?? entity.entityCategory;
  return category === "diagnostic";
}

export function isPrimaryControllable(entity, statesOrState = null) {
  if (!entity || entity.disabled_by || entity.disabled) return false;
  if (isIdentifyEntity(entity, statesOrState)) return false;
  const category = entity.entity_category ?? entity.entityCategory;
  if (category === "diagnostic" || category === "config") return false;
  const eid = entity.entity_id || entity.origEntityId || "";
  return [...CORE_CONTROLLABLE_DOMAINS, ...SECONDARY_PRIMARY_DOMAINS].includes(getDomain(eid));
}

export function pickPrimaryEntity(entities, statesOrState = null) {
  const active = (entities || []).filter(
    (e) =>
      e &&
      !e.disabled_by &&
      !e.disabled &&
      !isIdentifyEntity(e, statesOrState) &&
      (e.entity_category ?? e.entityCategory) !== "diagnostic" &&
      (e.entity_category ?? e.entityCategory) !== "config"
  );
  if (active.length === 0) return null;
  const core = active.find((e) =>
    CORE_CONTROLLABLE_DOMAINS.includes(getDomain(e.entity_id || e.origEntityId))
  );
  if (core) return core;
  const secondary = active.find((e) =>
    SECONDARY_PRIMARY_DOMAINS.includes(getDomain(e.entity_id || e.origEntityId))
  );
  return secondary || active[0] || null;
}

export function isGenericDeviceName(name) {
  const trimmed = String(name || "").trim();
  if (!trimmed) return true;
  return GENERIC_NAME_PATTERNS.some((re) => re.test(trimmed));
}

const WALL_SWITCH_OR_PANEL_RE =
  /(wall\s*switch|墙壁开关|墙开|智慧面板|智能面板|开关面板|magicpad|smart\s*panel|scene\s*panel|switch\s*panel|\bak0(45|46|50)\b|ws-euk|ws-usc|qbkg|ctrl_neutral|ctrl_ln)/i;

const PLUG_OR_OUTLET_RE = /(plug|outlet|socket|power\s*strip|插座|排插)/i;

/**
 * Detect whether a light entity is strictly on/off (no brightness/color_temp/RGB),
 * typical of Matter-bridged wall switch and smart panel relays.
 */
export function isOnOffOnlyLight(entity, statesOrState = null) {
  if (!entity) return false;
  const eid = entity.entity_id || entity.origEntityId || "";
  if (getDomain(eid) !== "light") return false;
  const stateObj = resolveStateObj(entity, statesOrState);
  const modes = stateObj?.attributes?.supported_color_modes;
  if (Array.isArray(modes) && modes.length > 0) {
    return modes.every((m) => m === "onoff" || m === "unknown");
  }
  return false;
}

/**
 * Identify wall switches and multi-key smart panels across HomeKit, Matter, and Z2M
 * (including Matter D1 switches & smart panels whose relays surface as onoff-only light.*).
 */
export function isWallSwitchOrPanelDevice(device, entities, states = null) {
  const active = (entities || []).filter(
    (e) => e && !e.disabled_by && !e.disabled && !isIdentifyEntity(e, states)
  );
  const raw = `${device?.name || ""} ${device?.name_by_user || ""} ${device?.model || ""}`;
  const isPlug = PLUG_OR_OUTLET_RE.test(raw);
  if (!isPlug && WALL_SWITCH_OR_PANEL_RE.test(raw)) {
    return true;
  }

  const lights = active.filter((e) => getDomain(e.entity_id || e.origEntityId) === "light");
  const events = active.filter((e) => getDomain(e.entity_id || e.origEntityId) === "event");
  const switches = active.filter((e) => getDomain(e.entity_id || e.origEntityId) === "switch");

  // Matter wall switches / panels expose onoff-only light relays alongside button event entities
  if (lights.length > 0 && events.length > 0 && lights.every((l) => isOnOffOnlyLight(l, states))) {
    return true;
  }

  // Multi-gang HomeKit/Z2M wall switches (2+ switches, no lights/covers/climate, not a power strip)
  if (!isPlug && switches.length >= 2 && lights.length === 0) {
    const nonSwitchCore = active.some((e) =>
      ["cover", "climate", "water_heater", "humidifier", "fan", "media_player", "vacuum"].includes(
        getDomain(e.entity_id || e.origEntityId)
      )
    );
    if (!nonSwitchCore) return true;
  }

  return false;
}

/**
 * Determine whether an entity acts as a physical relay that may feed constant power to smart lights
 * (all switch.* entities, plus onoff-only light.* relays on wall switches / smart panels).
 */
export function isRelayLikeEntity(entity, device, entities, states = null) {
  if (!entity || entity.disabled_by || entity.disabled || isIdentifyEntity(entity, states)) return false;
  const dom = getDomain(entity.entity_id || entity.origEntityId);
  if (dom === "switch") return true;
  if (dom === "light" && isWallSwitchOrPanelDevice(device, entities, states)) {
    const stateObj = resolveStateObj(entity, states);
    const modes = stateObj?.attributes?.supported_color_modes;
    if (!Array.isArray(modes) || modes.length === 0) return true;
    return isOnOffOnlyLight(entity, states);
  }
  return false;
}

/**
 * Determine whether a device acts primarily as a parent hub/bridge node with child devices
 * and no user-facing controllable primary entities of its own (e.g. M3 Hub, parent Matter bridge).
 */
export function isHubBridgeDevice(device, allDevices, entities, states = null) {
  if (!device) return false;
  const hasChildren = (allDevices || []).some((d) => d.via_device_id === device.id && !d.disabled_by);
  if (!hasChildren) return false;
  const active = (entities || []).filter(
    (e) =>
      e &&
      !e.disabled_by &&
      !e.disabled &&
      !isIdentifyEntity(e, states) &&
      (e.entity_category ?? e.entityCategory) !== "diagnostic" &&
      (e.entity_category ?? e.entityCategory) !== "config"
  );
  const hasRealControllable = active.some((e) =>
    ["light", "cover", "climate", "water_heater", "fan", "lock", "vacuum", "media_player", "camera"].includes(
      getDomain(e.entity_id || e.origEntityId)
    )
  );
  return !hasRealControllable;
}

/**
 * Determine a clean visual category for a device based on its active entities.
 * Returns { key, iconName, cssClass }
 */
export function getDeviceCategory(entities, states = null, device = null) {
  const active = (entities || []).filter((e) => !e.disabled_by && !isIdentifyEntity(e, states));
  const domains = new Set(active.map((e) => getDomain(e.entity_id || e.origEntityId)));

  if (domains.has("water_heater")) return { key: "climate", iconName: "flame", cssClass: "cat-climate" };
  if (domains.has("climate") || domains.has("humidifier")) {
    return { key: "climate", iconName: "catClimate", cssClass: "cat-climate" };
  }
  if (domains.has("cover")) return { key: "cover", iconName: "cover", cssClass: "cat-cover" };
  if (device && isWallSwitchOrPanelDevice(device, active, states)) {
    return { key: "switch", iconName: "catSwitch", cssClass: "cat-switch" };
  }
  if (domains.has("light")) return { key: "light", iconName: "catLight", cssClass: "cat-light" };
  if (domains.has("switch")) return { key: "switch", iconName: "catSwitch", cssClass: "cat-switch" };
  if (domains.has("lock")) return { key: "lock", iconName: "lock", cssClass: "cat-lock" };
  if (domains.has("fan")) return { key: "fan", iconName: "catFan", cssClass: "cat-fan" };
  if (domains.has("vacuum")) return { key: "vacuum", iconName: "catVacuum", cssClass: "cat-fan" };
  if (domains.has("media_player")) return { key: "media", iconName: "catMedia", cssClass: "cat-remote" };
  if (domains.has("camera")) return { key: "camera", iconName: "catCamera", cssClass: "cat-switch" };
  if (domains.has("event")) return { key: "remote", iconName: "catRemote", cssClass: "cat-remote" };
  if (domains.has("button")) return { key: "button", iconName: "buttonPress", cssClass: "cat-remote" };
  if (domains.has("binary_sensor") || domains.has("sensor")) {
    return { key: "sensor", iconName: "catSensor", cssClass: "cat-sensor" };
  }
  return { key: "device", iconName: "catDevice", cssClass: "cat-device" };
}

/**
 * Return the dedicated inline SVG icon key for any HA entity domain.
 */
export function getDomainIcon(domain, isIdentify = false) {
  if (domain === "button" && isIdentify) return "bell";
  const map = {
    light: "catLight",
    switch: "toggleOn",
    button: "buttonPress",
    cover: "cover",
    climate: "catClimate",
    water_heater: "flame",
    humidifier: "catClimate",
    fan: "catFan",
    event: "catRemote",
    remote: "catRemote",
    sensor: "catSensor",
    binary_sensor: "catBinary",
    lock: "lock",
    vacuum: "catVacuum",
    media_player: "catMedia",
    camera: "catCamera",
    alarm_control_panel: "shield",
    number: "sliders",
    select: "list",
    update: "download",
  };
  return map[domain] || "catDevice";
}

/**
 * Return a subtle semantic CSS tint class for a domain pill.
 */
export function getDomainTintClass(domain) {
  const map = {
    light: "dom-light",
    switch: "dom-switch",
    button: "dom-button",
    cover: "dom-cover",
    climate: "dom-climate",
    water_heater: "dom-climate",
    humidifier: "dom-climate",
    fan: "dom-fan",
    event: "dom-button",
    remote: "dom-button",
    sensor: "dom-sensor",
    binary_sensor: "dom-sensor",
    lock: "dom-lock",
    vacuum: "dom-fan",
    media_player: "dom-button",
    camera: "dom-switch",
  };
  return map[domain] || "";
}
