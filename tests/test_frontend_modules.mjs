/**
 * Zero-dependency Node.js unit tests for Quick Onboard v0.3.0 frontend ES modules.
 * Run with: node --test tests/test_frontend_modules.mjs
 */

import test from "node:test";
import assert from "node:assert/strict";

import {
  PatternMemory,
  buildBatchRenamePlan,
  buildLocalSuggestion,
  buildSmartEntityId,
  computeNextSequentialName,
  detectAreaNameMismatch,
  inferDeviceType,
  replaceAreaPrefix,
  transliterateToSlug,
} from "../custom_components/quick_onboard/frontend/smart-engine.js";
import {
  buildAiDiffPreview,
  buildAiPrompt,
  extractJsonFromText,
  fetchConversationAgents,
  requestAiSuggestions,
  sanitizeAiSuggestions,
} from "../custom_components/quick_onboard/frontend/ai-assistant.js";
import { runSmartAudit } from "../custom_components/quick_onboard/frontend/audit.js";
import {
  computeYamlDiff,
  generateDevicesYaml,
  parseDevicesYaml,
} from "../custom_components/quick_onboard/frontend/yaml-sync.js";
import { UndoManager } from "../custom_components/quick_onboard/frontend/undo.js";
import {
  ICONS,
  PANEL_VERSION,
  VIRTUAL_INTEGRATIONS,
  getDeviceCategory,
  getDomainIcon,
  getDomainTintClass,
  isDiagnosticEntity,
  isHubBridgeDevice,
  isIdentifyEntity,
  isOnOffOnlyLight,
  isPrimaryControllable,
  isRelayLikeEntity,
  isWallSwitchOrPanelDevice,
  pickPrimaryEntity,
} from "../custom_components/quick_onboard/frontend/constants.js";
import {
  I18N,
  SEVERITY_META,
  formatDiffField,
  formatDiffValue,
  formatEntityState,
  formatEventType,
  getDomainLabel,
} from "../custom_components/quick_onboard/frontend/i18n.js";

// -------------------- Smart Engine Tests --------------------

test("transliterateToSlug uses semantic dict and pinyin fallback without dropping Hanzi", () => {
  assert.equal(transliterateToSlug("书房吊柜灯带"), "study_cabinet_strip");
  assert.equal(transliterateToSlug("客厅飘窗射灯 1"), "living_room_bay_window_spot_1");
  // Pinyin fallback on custom Chinese characters not in SEMANTIC_DICT
  const slug = transliterateToSlug("茶室酒柜壁龛灯");
  assert.ok(slug.includes("cha") && slug.includes("jiu") && slug.includes("kan") && slug.includes("light"));
});

test("buildSmartEntityId avoids whole-home collisions with incremental suffixes", () => {
  const taken = new Set(["light.living_room_spot", "light.living_room_spot_2"]);
  const nextId = buildSmartEntityId({
    entity: { entity_id: "light.dimmer_1", original_name: "Lightbulb" },
    areaName: "客厅",
    deviceName: "客厅射灯",
    suffixName: "",
    isSinglePrimary: true,
    takenIds: taken,
  });
  assert.equal(nextId, "light.living_room_spot_3");
});

test("computeNextSequentialName increments existing numbered and unnumbered room siblings", () => {
  assert.equal(
    computeNextSequentialName({ basePrefix: "客厅射灯", existingNames: ["客厅射灯 1", "客厅射灯 2"] }),
    "客厅射灯 3"
  );
  assert.equal(
    computeNextSequentialName({ basePrefix: "客厅窗帘", existingNames: ["客厅窗帘"] }),
    "客厅窗帘 2"
  );
  assert.equal(
    computeNextSequentialName({ basePrefix: "客厅射灯", existingNames: [], preferNumbered: true }),
    "客厅射灯 1"
  );
});

test("PatternMemory learns model naming template, labels, and Assist preference for next device", () => {
  const mem = new PatternMemory("test_mem_key_non_browser");
  const dev1 = { id: "d1", name: "Dimmer 1", model: "AL182", manufacturer: "DemoLights", area_id: "living" };
  const dev2 = { id: "d2", name: "Dimmer 2", model: "AL182", manufacturer: "DemoLights", area_id: null };

  mem.record({
    device: dev1,
    areaName: "客厅",
    deviceName: "客厅射灯 1",
    deviceLabels: [],
    primaryEntityLabels: ["main_lighting", "away_off"],
    primaryAssistExpose: true,
  });

  const areas = [{ area_id: "living", name: "客厅" }];
  const labels = [
    { label_id: "main_lighting", name: "主照明" },
    { label_id: "away_off", name: "离家必关" },
  ];
  const allDevices = [
    { ...dev1, name_by_user: "客厅射灯 1" },
    dev2,
  ];
  const ent2 = [{ entity_id: "light.dimmer_2", device_id: "d2", original_name: "Lightbulb" }];

  const sug = buildLocalSuggestion({
    device: dev2,
    entities: ent2,
    areas,
    labels,
    allDevices,
    states: { "light.dimmer_2": { state: "off", attributes: { supported_color_modes: ["brightness"] } } },
    walkAreaId: "living",
    patternMemory: mem,
    lang: "zh",
  });

  assert.equal(sug.applied, true);
  assert.equal(sug.areaId, "living");
  assert.equal(sug.deviceName, "客厅射灯 2");
  assert.deepEqual(sug.primaryEntityLabels, ["main_lighting", "away_off"]);
  assert.equal(sug.assistMap["light.dimmer_2"], true);
});

test("inferDeviceType classifies bath heaters, multi-gang switches, and curtains", () => {
  const heater = inferDeviceType(
    { name: "Bath Heater", model: "AX021" },
    [{ entity_id: "climate.bath_heater_1" }],
    {},
    "zh"
  );
  assert.equal(heater.noun, "浴霸");

  const sw3 = inferDeviceType(
    { name: "Wall Switch" },
    [{ entity_id: "switch.s1" }, { entity_id: "switch.s2" }, { entity_id: "switch.s3" }],
    {},
    "zh"
  );
  assert.equal(sw3.noun, "三键开关");
});

// -------------------- AI Assistant Tests --------------------

test("extractJsonFromText strips markdown code fences and surrounding prose", () => {
  const raw = 'Here is your result:\n```json\n{"suggestions":[{"device_id":"d1","name":"客厅主灯"}]}\n```\nHope this helps!';
  const parsed = extractJsonFromText(raw);
  assert.equal(parsed.suggestions[0].name, "客厅主灯");
});

test("sanitizeAiSuggestions filters out unknown device IDs and hallucinated labels", () => {
  const cleaned = sanitizeAiSuggestions(
    {
      suggestions: [
        {
          device_id: "d1",
          name: "书房吸顶灯",
          area_name: "书房",
          labels: ["main_lighting", "hallucinated_label"],
          aliases: ["书房主灯"],
          assist_expose: true,
        },
        { device_id: "unknown_dev", name: "Ignore Me" },
      ],
    },
    {
      allowedDeviceIds: new Set(["d1"]),
      validLabelIds: new Set(["main_lighting"]),
      areas: [{ area_id: "study", name: "书房" }],
    }
  );
  assert.equal(cleaned.length, 1);
  assert.equal(cleaned[0].area_id, "study");
  assert.deepEqual(cleaned[0].labels, ["main_lighting"]);
});

test("fetchConversationAgents sorts external LLM agents before built-in rule agent", async () => {
  const mockHass = {
    async callWS(msg) {
      if (msg.type === "conversation/agent/list") {
        return {
          agents: [
            { id: "conversation.home_assistant", name: "Home Assistant" },
            { id: "conversation.gemini", name: "Google Gemini" },
          ],
        };
      }
      return {};
    },
  };
  const agents = await fetchConversationAgents(mockHass);
  assert.equal(agents[0].id, "conversation.gemini");
  assert.equal(agents[0].isBuiltIn, false);
  assert.equal(agents[1].isBuiltIn, true);
});

test("requestAiSuggestions falls back from conversation/process to call_service and builds Diff", async () => {
  const mockHass = {
    async callWS(msg) {
      if (msg.type === "conversation/process") throw new Error("Unsupported command");
      if (msg.type === "call_service" && msg.domain === "conversation") {
        return {
          response: {
            response: {
              speech: {
                plain: {
                  speech: JSON.stringify({
                    suggestions: [
                      {
                        device_id: "d1",
                        name: "客厅主灯",
                        labels: ["main_lighting"],
                        assist_expose: true,
                        reason: "更自然",
                      },
                    ],
                  }),
                },
              },
            },
          },
        };
      }
      throw new Error("Unexpected");
    },
  };

  const suggestions = await requestAiSuggestions({
    hass: mockHass,
    agentId: "conversation.gemini",
    devicesPayload: [{ device_id: "d1", current_name: "Dimmer 1", entities: [{ entity_id: "light.d1" }] }],
    areas: [{ area_id: "living", name: "客厅" }],
    labels: [{ label_id: "main_lighting", name: "主照明" }],
    lang: "zh",
  });

  const diffs = buildAiDiffPreview({
    suggestions,
    devicesById: new Map([["d1", { id: "d1", name: "Dimmer 1", area_id: null, labels: [] }]]),
    entitiesByDeviceId: new Map([["d1", [{ entity_id: "light.d1", labels: [], aliases: [] }]]]),
    exposedMap: {},
    areas: [{ area_id: "living", name: "客厅" }],
    labels: [{ label_id: "main_lighting", name: "主照明" }],
  });

  assert.equal(diffs.length, 1);
  assert.ok(diffs[0].changes.some((c) => c.field === "name" && c.newVal === "客厅主灯"));
  assert.ok(diffs[0].changes.some((c) => c.field === "assist" && c.newVal === "ON"));
});

// -------------------- Audit Tests --------------------

test("runSmartAudit detects all 6 hygiene and reliability issue categories", () => {
  const devices = [
    { id: "d1", name_by_user: "客厅射灯", labels: [] },
    { id: "d2", name_by_user: "客厅射灯", labels: ["always_on_guard"] },
    { id: "d3", name_by_user: "门磁", labels: [] },
  ];
  const entities = [
    { entity_id: "light.spot_1", device_id: "d1", name: "Lightbulb", labels: [] },
    { entity_id: "button.spot_1_identify", device_id: "d1", original_name: "Identify", labels: [], hidden_by: null },
    { entity_id: "switch.relay_1", device_id: "d2", name: "", labels: ["always_on_guard"] },
    { entity_id: "binary_sensor.door", device_id: "d3", name: "", labels: [] },
    { entity_id: "sensor.door_battery", device_id: "d3", original_name: "Battery", labels: [] },
  ];
  const states = {
    "light.spot_1": { state: "on", attributes: {} },
    "switch.relay_1": { state: "unavailable", attributes: {} },
    "binary_sensor.door": { state: "off", attributes: {} },
    "sensor.door_battery": { state: "15", attributes: { device_class: "battery", unit_of_measurement: "%" } },
  };
  const exposedMap = {
    "switch.relay_1": { conversation: true },
    "sensor.door_battery": { conversation: true },
  };

  const res = runSmartAudit({ devices, entities, states, exposedMap, exposeApiSupported: true });
  const ids = new Set(res.categories.map((c) => c.id));
  assert.ok(ids.has("risky_assist"));
  assert.ok(ids.has("unhidden_identify"));
  assert.ok(ids.has("redundant_name"));
  assert.ok(ids.has("duplicate_name"));
  assert.ok(ids.has("offline"));
  assert.ok(ids.has("low_battery"));
  assert.equal(res.highCount, 2); // relay_1 + door_battery
});

// -------------------- YAML Sync Tests --------------------

test("YAML export -> parse round-trip and diff computation keep entity_id rename opt-in", () => {
  const liveDevices = [
    { id: "d1", name_by_user: "书房灯带", area_id: "study", labels: ["ambient_light"], manufacturer: "Demo", model: "AL1" },
  ];
  const liveEntities = [
    { entity_id: "light.study_strip", device_id: "d1", name: "", aliases: ["灯带"], labels: ["away_off"], hidden_by: null },
  ];
  const areas = [
    { area_id: "study", name: "书房", floor_id: "f2" },
    { area_id: "living", name: "客厅", floor_id: "f1" },
  ];
  const floors = [
    { floor_id: "f1", name: "一楼", level: 1 },
    { floor_id: "f2", name: "二楼", level: 2 },
  ];
  const labels = [
    { label_id: "ambient_light", name: "调光氛围" },
    { label_id: "away_off", name: "离家必关" },
  ];

  const exported = generateDevicesYaml({
    devices: liveDevices,
    entitiesByDevice: new Map([["d1", liveEntities]]),
    areasById: new Map(areas.map((a) => [a.area_id, a])),
    floorsById: new Map(floors.map((f) => [f.floor_id, f])),
    exposedMap: { "light.study_strip": { conversation: true } },
    exposeApiSupported: true,
    getIntegrationDomain: () => "mqtt",
    isDeviceNeedsSetup: () => false,
  });

  // Round-trip identical YAML -> zero diffs
  const parsedSame = parseDevicesYaml(exported);
  const diffSame = computeYamlDiff({
    parsedDevices: parsedSame.devices,
    devices: liveDevices,
    entities: liveEntities,
    areas,
    labels,
    exposedMap: { "light.study_strip": { conversation: true } },
    exposeApiSupported: true,
  });
  assert.equal(diffSame.diffs.length, 0);

  // Modified YAML with new name, new area, and entity_id rename
  const editedYaml = exported
    .replace("书房灯带", "客厅灯带")
    .replace("area_id: study", "area_id: living")
    .replace("entity_id: light.study_strip", "entity_id: light.living_strip");

  const parsedEdited = parseDevicesYaml(editedYaml);
  const diffEdited = computeYamlDiff({
    parsedDevices: parsedEdited.devices,
    devices: liveDevices,
    entities: liveEntities,
    areas,
    labels,
    exposedMap: { "light.study_strip": { conversation: true } },
    exposeApiSupported: true,
  });

  assert.equal(diffEdited.diffs.length, 1);
  assert.equal(diffEdited.diffs[0].devicePatch.name_by_user, "客厅灯带");
  assert.equal(diffEdited.diffs[0].devicePatch.area_id, "living");
  assert.equal(diffEdited.diffs[0].hasEntityIdRename, true);
  assert.equal(diffEdited.diffs[0].allowEntityIdRename, false); // Safe default!
});

// -------------------- Undo Manager Tests --------------------

test("UndoManager reverses device, renamed entity_id, and Assist exposure cleanly", async () => {
  const undo = new UndoManager(2);
  const calls = [];
  const mockHass = {
    async callWS(msg) {
      calls.push(msg);
      return {};
    },
  };

  undo.push({
    label: "Edit Spot 1",
    devices: [{ device_id: "d1", name_by_user: null, area_id: null, labels: [] }],
    entities: [
      {
        current_entity_id: "light.living_spot_1",
        restore_entity_id: "light.dimmer_1",
        name: null,
        aliases: [],
        labels: [],
        hidden_by: null,
      },
    ],
    exposes: [{ entity_id: "light.dimmer_1", should_expose: false }],
  });

  assert.equal(undo.size, 1);
  const res = await undo.undoLast(mockHass, true);
  assert.equal(res.undone, true);
  assert.equal(res.label, "Edit Spot 1");
  assert.equal(undo.size, 0);

  assert.equal(calls.length, 3);
  assert.equal(calls[0].type, "config/device_registry/update");
  assert.equal(calls[1].type, "config/entity_registry/update");
  assert.equal(calls[1].entity_id, "light.living_spot_1");
  assert.equal(calls[1].new_entity_id, "light.dimmer_1");
  assert.equal(calls[2].type, "homeassistant/expose_entity");
  assert.deepEqual(calls[2].entity_ids, ["light.dimmer_1"]);
  assert.equal(calls[2].should_expose, false);
});

// -------------------- Localization & Iconography Tests --------------------

test("I18N zh and en have identical key parity and callable switch helpers", () => {
  const zhKeys = Object.keys(I18N.zh).sort();
  const enKeys = Object.keys(I18N.en).sort();
  assert.deepEqual(zhKeys, enKeys);
  assert.equal(I18N.zh.testSwitch(3), "试切 3s");
  assert.equal(I18N.en.testSwitch(3), "Test 3s");
  assert.ok(I18N.zh.justTriggered("关 → 开").includes("刚刚触发"));
  assert.ok(I18N.zh.identifySentSwitch.includes("按键认亲"));
});

test("formatEntityState localizes switch on/off, light, button, event, and offline with valid icons", () => {
  const swOn = formatEntityState({ domain: "switch", state: "on", lang: "zh" });
  assert.equal(swOn.text, "已开启");
  assert.equal(swOn.iconName, "toggleOn");
  assert.equal(swOn.tone, "on");
  assert.ok(ICONS[swOn.iconName]);

  const swOff = formatEntityState({ domain: "switch", state: "off", lang: "zh", compact: true });
  assert.equal(swOff.text, "关");
  assert.equal(swOff.iconName, "toggleOff");
  assert.equal(swOff.tone, "off");
  assert.ok(ICONS[swOff.iconName]);

  const lightOn = formatEntityState({
    domain: "light",
    state: "on",
    attributes: { brightness: 128 },
    lang: "zh",
    compact: true,
  });
  assert.equal(lightOn.text, "开 50%");
  assert.equal(lightOn.iconName, "bulbOn");
  assert.ok(ICONS[lightOn.iconName]);

  const idBtn = formatEntityState({ domain: "button", state: "unknown", isIdentify: true, lang: "zh" });
  assert.equal(idBtn.text, "识别按键");
  assert.equal(idBtn.iconName, "bell");

  const regBtn = formatEntityState({ domain: "button", state: "unknown", isIdentify: false, lang: "zh" });
  assert.equal(regBtn.text, "按键");
  assert.equal(regBtn.iconName, "buttonPress");
  assert.ok(ICONS[regBtn.iconName]);

  const ev = formatEntityState({
    domain: "event",
    state: "2026-12-19T12:00:00Z",
    attributes: { event_type: "flip180" },
    lang: "zh",
  });
  assert.equal(ev.text, "翻转 180°");
  assert.equal(formatEventType("single_press", "zh"), "单击");

  const offline = formatEntityState({ domain: "switch", state: "unavailable", lang: "zh" });
  assert.equal(offline.text, "离线");
  assert.equal(offline.iconName, "wifiOff");
  assert.ok(ICONS[offline.iconName]);
});

test("formatDiffField and formatDiffValue translate name, labels, assist ON/OFF, and entity fields into Chinese with icons", () => {
  const labels = [
    { label_id: "away_off", name: "离家必关" },
    { label_id: "ambient_light", name: "调光氛围" },
  ];

  const fName = formatDiffField("name", "zh");
  assert.equal(fName.label, "名称");
  assert.ok(ICONS[fName.iconName]);

  const fLabels = formatDiffField("labels", "zh");
  assert.equal(fLabels.label, "标签");
  assert.ok(ICONS[fLabels.iconName]);

  const vLabels = formatDiffValue("labels", "away_off, ambient_light", { lang: "zh", labels });
  assert.equal(vLabels.text, "离家必关、调光氛围");

  const fEntAssist = formatDiffField("switch.wall_1 Assist", "zh");
  assert.equal(fEntAssist.label, "switch.wall_1 · 语音暴露");
  assert.equal(fEntAssist.baseKey, "assist");

  const vOn = formatDiffValue("assist", "ON", { lang: "zh" });
  assert.equal(vOn.text, "开启");
  assert.equal(vOn.iconName, "toggleOn");

  const vOff = formatDiffValue("assist", "OFF", { lang: "zh" });
  assert.equal(vOff.text, "关闭");
  assert.equal(vOff.iconName, "toggleOff");

  const vHidden = formatDiffValue("hidden", "true", { lang: "zh" });
  assert.equal(vHidden.text, "已隐藏");
  assert.equal(vHidden.iconName, "eyeOff");
});

test("All domain, category, and severity icon keys resolve to valid inline SVGs", () => {
  const domains = [
    "light",
    "switch",
    "button",
    "cover",
    "climate",
    "fan",
    "event",
    "sensor",
    "binary_sensor",
    "lock",
    "vacuum",
    "media_player",
    "camera",
  ];
  for (const d of domains) {
    const ic = getDomainIcon(d);
    assert.ok(ICONS[ic], `Missing icon ${ic} for domain ${d}`);
    assert.ok(getDomainLabel(d, "zh").length > 0);
    assert.ok(typeof getDomainTintClass(d) === "string");
    const cat = getDeviceCategory([{ entity_id: `${d}.sample` }]);
    assert.ok(ICONS[cat.iconName], `Missing category icon ${cat.iconName}`);
  }
  for (const sev of Object.values(SEVERITY_META.zh)) {
    assert.ok(ICONS[sev.iconName], `Missing severity icon ${sev.iconName}`);
  }
});

// -------------------- Localized Identify & Multi-Endpoint Matter Tests --------------------

test("isIdentifyEntity detects Chinese Matter/HomeKit '确认' buttons via device_class, registry metadata, and diagnostic fallbacks without false positives", () => {
  // 1. Matter multi-endpoint renamed entity_id without 'identify', state device_class === 'identify'
  const matterRenamed = {
    entity_id: "button.living_room_panel_3",
    original_name: "确认 (3)",
    name: null,
    entity_category: "diagnostic",
    platform: "matter",
  };
  const states = {
    "button.living_room_panel_3": {
      state: "unknown",
      attributes: { device_class: "identify", friendly_name: "客厅面板 确认 (3)" },
    },
    "button.custom_restart": {
      state: "unknown",
      attributes: { device_class: "restart", friendly_name: "路由器 确认" },
    },
  };
  assert.equal(isIdentifyEntity(matterRenamed, states), true);
  assert.equal(isDiagnosticEntity(matterRenamed, states), true);
  assert.equal(isPrimaryControllable(matterRenamed, states), false);

  // 2. Registry original_device_class === 'identify' (even without states and even if user renamed it)
  const renamedByUser = {
    entity_id: "button.hub_custom_btn",
    original_name: "确认",
    name: "开关",
    original_device_class: "identify",
    platform: "homekit_controller",
  };
  assert.equal(isIdentifyEntity(renamedByUser), true);

  // 3. Matter Chinese pinyin entity_id (que_ren) when disabled / no state
  const matterQueRen = {
    entity_id: "button.smart_panel_s1_que_ren",
    original_name: "确认",
    entity_category: "diagnostic",
    platform: "matter",
  };
  assert.equal(isIdentifyEntity(matterQueRen), true);

  // 4. Negative: explicit non-identify device_class ('restart') must NOT match
  const restartBtn = {
    entity_id: "button.custom_restart",
    original_name: "确认",
    entity_category: "diagnostic",
  };
  assert.equal(isIdentifyEntity(restartBtn, states), false);

  // 5. Negative: user custom non-diagnostic template button named '确认' must NOT match
  const userConfirmBtn = {
    entity_id: "button.door_confirm",
    original_name: "确认",
    entity_category: null,
    platform: "template",
  };
  assert.equal(isIdentifyEntity(userConfirmBtn), false);
});

test("pickPrimaryEntity skips Chinese Matter Identify buttons and diagnostic sensors", () => {
  const entities = [
    { entity_id: "button.panel_3", original_name: "确认 (3)", entity_category: "diagnostic", platform: "matter" },
    { entity_id: "sensor.panel_pos_6", original_name: "当前开关位置 (6)", entity_category: "diagnostic", platform: "matter" },
    { entity_id: "light.panel_light_3", original_name: "灯光 (3)", entity_category: null, platform: "matter" },
    { entity_id: "event.panel_btn_6", original_name: "按钮 (6)", entity_category: null, platform: "matter" },
  ];
  const states = {
    "button.panel_3": { state: "unknown", attributes: { device_class: "identify" } },
    "light.panel_light_3": { state: "off", attributes: {} },
  };

  const primary = pickPrimaryEntity(entities, states);
  assert.equal(primary?.entity_id, "light.panel_light_3");

  // Also works with editor draft shape
  const drafts = [
    { origEntityId: "button.panel_3", disabled: false, isIdentify: true, entityCategory: "diagnostic" },
    { origEntityId: "event.panel_btn_6", disabled: false, isIdentify: false, entityCategory: null },
    { origEntityId: "light.panel_light_3", disabled: false, isIdentify: false, entityCategory: null },
  ];
  assert.equal(pickPrimaryEntity(drafts, states)?.origEntityId, "light.panel_light_3");
});

test("runSmartAudit catches unhidden Chinese Matter '确认' Identify buttons and exposed diagnostic entities", () => {
  const devices = [{ id: "dev_panel", name_by_user: "客厅智能面板", labels: [] }];
  const entities = [
    { entity_id: "button.living_room_panel_3", device_id: "dev_panel", original_name: "确认 (3)", entity_category: "diagnostic", hidden_by: null, platform: "matter" },
    { entity_id: "button.living_room_panel_4", device_id: "dev_panel", original_name: "确认 (4)", entity_category: "diagnostic", hidden_by: null, platform: "matter" },
    { entity_id: "light.living_room_panel_light_3", device_id: "dev_panel", original_name: "灯光 (3)", entity_category: null, hidden_by: null, platform: "matter" },
    { entity_id: "sensor.living_room_panel_diag", device_id: "dev_panel", original_name: "诊断状态", entity_category: "diagnostic", hidden_by: null, platform: "matter" },
  ];
  const states = {
    "button.living_room_panel_3": { state: "unknown", attributes: { device_class: "identify" } },
    "button.living_room_panel_4": { state: "unknown", attributes: { device_class: "identify" } },
    "light.living_room_panel_light_3": { state: "off", attributes: {} },
    "sensor.living_room_panel_diag": { state: "ok", attributes: {} },
  };
  const exposedMap = {
    "button.living_room_panel_3": { conversation: true },
    "sensor.living_room_panel_diag": { conversation: true },
    "light.living_room_panel_light_3": { conversation: true },
  };

  const res = runSmartAudit({ devices, entities, states, exposedMap, exposeApiSupported: true });
  const identifyCat = res.categories.find((c) => c.id === "unhidden_identify");
  const assistCat = res.categories.find((c) => c.id === "risky_assist");

  assert.ok(identifyCat);
  assert.equal(identifyCat.items.length, 2);
  assert.ok(assistCat);
  assert.deepEqual(
    assistCat.items.map((i) => i.entityId).sort(),
    ["button.living_room_panel_3", "sensor.living_room_panel_diag"]
  );
});

test("buildSmartEntityId and buildLocalSuggestion preserve Identify suffix and avoid exposing Chinese Matter Identify buttons", () => {
  const states = {
    "button.smart_panel_que_ren_3": { state: "unknown", attributes: { device_class: "identify" } },
    "light.smart_panel_light_3": { state: "off", attributes: { supported_color_modes: ["onoff"] } },
  };

  const idSlug = buildSmartEntityId({
    entity: { entity_id: "button.smart_panel_que_ren_3", original_name: "确认 (3)", entity_category: "diagnostic" },
    areaName: "客厅",
    deviceName: "客厅面板",
    suffixName: "",
    isSinglePrimary: false,
    takenIds: new Set(),
    states,
  });
  assert.equal(idSlug, "button.living_room_panel_identify_3");

  const sug = buildLocalSuggestion({
    device: { id: "dp1", name: "Smart Panel", model: "S1", manufacturer: "Demo", area_id: "living" },
    entities: [
      { entity_id: "button.smart_panel_que_ren_3", device_id: "dp1", original_name: "确认 (3)", entity_category: "diagnostic" },
      { entity_id: "light.smart_panel_light_3", device_id: "dp1", original_name: "灯光 (3)", entity_category: null },
    ],
    areas: [{ area_id: "living", name: "客厅" }],
    labels: [{ label_id: "main_lighting", name: "主照明" }],
    allDevices: [],
    states,
    walkAreaId: "",
    patternMemory: null,
    lang: "zh",
  });
  assert.equal(sug.assistMap["button.smart_panel_que_ren_3"], false);
  // v0.3.0: onoff-only light on a Smart Panel is treated as a relay and NOT exposed to Assist by default
  assert.equal(sug.assistMap["light.smart_panel_light_3"], false);

  // Regular smart light with brightness SHOULD still be exposed to Assist
  const lightSug = buildLocalSuggestion({
    device: { id: "dl1", name: "Dimmer 1", model: "AL182", manufacturer: "Demo", area_id: "living" },
    entities: [
      { entity_id: "light.dimmer_1", device_id: "dl1", original_name: "Lightbulb", entity_category: null },
    ],
    areas: [{ area_id: "living", name: "客厅" }],
    labels: [{ label_id: "main_lighting", name: "主照明" }],
    allDevices: [],
    states: { "light.dimmer_1": { state: "off", attributes: { supported_color_modes: ["brightness"] } } },
    walkAreaId: "",
    patternMemory: null,
    lang: "zh",
  });
  assert.equal(lightSug.assistMap["light.dimmer_1"], true);
  assert.equal(I18N.zh.autoHideIdentifyCount(19).includes("19"), true);
  assert.equal(I18N.zh.showIdentifyEntities(19).includes("确认"), true);
  assert.equal(I18N.en.autoHideIdentifyCount(19).includes("19"), true);
});

// -------------------- v0.3.0 Feature Tests --------------------

test("Matter wall switch & smart panel relay detection works for onoff-only light.* without misclassifying dimmable lights or plugs", () => {
  assert.equal(PANEL_VERSION, "0.3.0");

  const d1Dev = { id: "d1", name: "Wall Switch D1", model: "Wall Switch D1" };
  const d1Ents = [
    { entity_id: "light.d1_relay_1", original_name: "灯光 (1)" },
    { entity_id: "light.d1_relay_2", original_name: "灯光 (2)" },
    { entity_id: "event.d1_btn_1", original_name: "按钮 (1)" },
    { entity_id: "event.d1_btn_2", original_name: "按钮 (2)" },
  ];
  const d1States = {
    "light.d1_relay_1": { state: "on", attributes: { supported_color_modes: ["onoff"] } },
    "light.d1_relay_2": { state: "on", attributes: { supported_color_modes: ["onoff"] } },
  };

  assert.equal(isOnOffOnlyLight(d1Ents[0], d1States), true);
  assert.equal(isWallSwitchOrPanelDevice(d1Dev, d1Ents, d1States), true);
  assert.equal(isRelayLikeEntity(d1Ents[0], d1Dev, d1Ents, d1States), true);
  assert.equal(getDeviceCategory(d1Ents, d1States, d1Dev).key, "switch");
  assert.equal(inferDeviceType(d1Dev, d1Ents, d1States, "zh").noun, "双键开关");

  // Smart bulb with brightness is NOT a wall switch relay
  const bulbDev = { id: "b1", name: "Lightbulb 1", model: "AL106" };
  const bulbEnts = [{ entity_id: "light.bulb_1", original_name: "Lightbulb" }];
  const bulbStates = { "light.bulb_1": { state: "off", attributes: { supported_color_modes: ["color_temp"] } } };
  assert.equal(isWallSwitchOrPanelDevice(bulbDev, bulbEnts, bulbStates), false);
  assert.equal(isRelayLikeEntity(bulbEnts[0], bulbDev, bulbEnts, bulbStates), false);

  // Smart plug is NOT classified as a wall switch even if it has switch.*
  const plugDev = { id: "p1", name: "Smart Plug", model: "SP-01" };
  const plugEnts = [{ entity_id: "switch.plug_1" }, { entity_id: "switch.plug_2" }];
  assert.equal(isWallSwitchOrPanelDevice(plugDev, plugEnts, {}), false);
});

test("isHubBridgeDevice and expanded VIRTUAL_INTEGRATIONS classify parent hubs and virtual services cleanly", () => {
  const hub = { id: "hub_m3", name: "Hub M3", area_id: "living" };
  const child = { id: "child_1", name: "Wall Switch", via_device_id: "hub_m3", disabled_by: null };
  assert.equal(isHubBridgeDevice(hub, [hub, child], [], {}), true);
  assert.equal(
    isHubBridgeDevice(hub, [hub, child], [{ entity_id: "light.hub_nightlight", entity_category: null }], {}),
    false
  );
  assert.ok(VIRTUAL_INTEGRATIONS.has("workday"));
  assert.ok(VIRTUAL_INTEGRATIONS.has("go2rtc"));
  assert.ok(VIRTUAL_INTEGRATIONS.has("thread"));
  assert.ok(VIRTUAL_INTEGRATIONS.has("mcp_server"));
});

test("Expanded SEMANTIC_DICT, stem+number dedupe, spacing style learning, and PatternMemory.useSpace", () => {
  assert.equal(transliterateToSlug("书房墙壁开关"), "study_wall_switch");
  assert.equal(transliterateToSlug("主卧梳妆台筒灯"), "master_bedroom_vanity_downlight");
  assert.equal(transliterateToSlug("客厅零冷水热水器"), "living_room_zero_cold_water_heater");

  // Adjacent stem+number dedupe prevents switch_switch1
  const deduped = buildSmartEntityId({
    entity: { entity_id: "switch.raw_1", original_name: "Switch 1" },
    areaName: "书房",
    deviceName: "书房墙壁开关",
    suffixName: "",
    isSinglePrimary: false,
    takenIds: new Set(),
  });
  assert.equal(deduped, "switch.study_wall_switch_1");

  // Sibling spacing auto-detection: no-space siblings produce no-space next name
  assert.equal(
    computeNextSequentialName({ basePrefix: "主卧射灯", existingNames: ["主卧射灯1", "主卧射灯2"] }),
    "主卧射灯3"
  );

  // PatternMemory learns no-space numbering habit
  const mem = new PatternMemory("test_mem_nospace_v3");
  const d1 = { id: "s1", name: "Light 1", model: "AL106", manufacturer: "Demo" };
  const d2 = { id: "s2", name: "Light 2", model: "AL106", manufacturer: "Demo" };
  mem.record({
    device: d1,
    areaName: "主卧",
    deviceName: "主卧射灯1",
    deviceLabels: [],
    primaryEntityLabels: ["main_lighting"],
    primaryAssistExpose: true,
  });
  const sug = buildLocalSuggestion({
    device: d2,
    entities: [{ entity_id: "light.s2", device_id: "s2", original_name: "Lightbulb" }],
    areas: [{ area_id: "mb", name: "主卧" }],
    labels: [{ label_id: "main_lighting", name: "主照明" }],
    allDevices: [{ ...d1, area_id: "mb", name_by_user: "主卧射灯1" }, d2],
    states: { "light.s2": { state: "off", attributes: { supported_color_modes: ["brightness"] } } },
    walkAreaId: "mb",
    patternMemory: mem,
    lang: "zh",
  });
  assert.equal(sug.deviceName, "主卧射灯2");
});

test("detectAreaNameMismatch and replaceAreaPrefix handle cross-room mismatches without substring false positives", () => {
  const areas = [
    { area_id: "balcony", name: "阳台" },
    { area_id: "balcony_bed", name: "阳台卧室" },
    { area_id: "study", name: "书房" },
    { area_id: "living", name: "客厅" },
  ];

  // Cross-room mismatch: named "客厅吸顶灯" but assigned to "书房"
  const mm = detectAreaNameMismatch("客厅吸顶灯", "书房", areas);
  assert.deepEqual(mm, { matchedAreaId: "living", matchedAreaName: "客厅" });
  assert.equal(replaceAreaPrefix("客厅吸顶灯", "客厅", "书房"), "书房吸顶灯");

  // Substring safety: "阳台卧室墙壁开关" in "阳台卧室" must NOT match "阳台"
  assert.equal(detectAreaNameMismatch("阳台卧室墙壁开关", "阳台卧室", areas), null);

  // Longest-prefix match: "阳台卧室吸顶灯" placed in "书房" matches "阳台卧室" (not "阳台")
  const mmLong = detectAreaNameMismatch("阳台卧室吸顶灯", "书房", areas);
  assert.deepEqual(mmLong, { matchedAreaId: "balcony_bed", matchedAreaName: "阳台卧室" });
});

test("buildBatchRenamePlan generates sequential names and collision-free entity IDs", () => {
  const devices = [
    { id: "d1", name: "Spot A", area_id: "living" },
    { id: "d2", name: "Spot B", area_id: "living" },
    { id: "d3", name: "Spot C", area_id: "living" },
  ];
  const allEntities = [
    { entity_id: "light.raw_1", device_id: "d1", original_name: "Lightbulb" },
    { entity_id: "light.raw_2", device_id: "d2", original_name: "Lightbulb" },
    { entity_id: "light.raw_3", device_id: "d3", original_name: "Lightbulb" },
    { entity_id: "light.living_room_spot_2", device_id: "other_dev", original_name: "Lightbulb" },
  ];
  const entitiesByDevice = new Map([
    ["d1", [allEntities[0]]],
    ["d2", [allEntities[1]]],
    ["d3", [allEntities[2]]],
  ]);
  const areasById = new Map([["living", { area_id: "living", name: "客厅" }]]);

  const plan = buildBatchRenamePlan({
    devices,
    entitiesByDevice,
    areasById,
    template: "客厅射灯{n}",
    startNum: 1,
    allEntities,
  });

  assert.equal(plan.length, 3);
  assert.equal(plan[0].newName, "客厅射灯1");
  assert.equal(plan[1].newName, "客厅射灯2");
  assert.equal(plan[2].newName, "客厅射灯3");
  assert.equal(plan[0].entityRenames[0].newEntityId, "light.living_room_spot_1");
  // Collides with other_dev's light.living_room_spot_2 -> auto-disambiguated!
  assert.equal(plan[1].entityRenames[0].newEntityId, "light.living_room_spot_2_2");
  assert.equal(plan[2].entityRenames[0].newEntityId, "light.living_room_spot_3");
});

test("runSmartAudit v0.3.0 catches unprotected_relay, area_mismatch, and stale unknown ghost switches", () => {
  const areas = [
    { area_id: "study", name: "书房" },
    { area_id: "living", name: "客厅" },
  ];
  const devices = [
    { id: "sw_d1", name_by_user: "书房墙壁开关", area_id: "study", model: "Wall Switch D1", labels: ["away_off"] },
    { id: "mis_1", name_by_user: "客厅射灯1", area_id: "study", labels: ["main_lighting"] },
    { id: "ghost_1", name_by_user: "旧书房开关", area_id: "study", labels: [] },
  ];
  const entities = [
    { entity_id: "light.d1_relay_1", device_id: "sw_d1", labels: ["always_on_guard"], hidden_by: null },
    { entity_id: "event.d1_btn_1", device_id: "sw_d1", labels: [], hidden_by: null },
    { entity_id: "light.mis_1", device_id: "mis_1", labels: [], hidden_by: null },
    { entity_id: "switch.ghost_1", device_id: "ghost_1", labels: [], hidden_by: null },
  ];
  const states = {
    "light.d1_relay_1": { state: "on", attributes: { supported_color_modes: ["onoff"] } },
    "light.mis_1": { state: "off", attributes: { supported_color_modes: ["brightness"] } },
    "switch.ghost_1": { state: "unknown", attributes: {} },
  };

  const res = runSmartAudit({ devices, entities, areas, states, exposedMap: {}, exposeApiSupported: true });
  const relayCat = res.categories.find((c) => c.id === "unprotected_relay");
  const mmCat = res.categories.find((c) => c.id === "area_mismatch");
  const offCat = res.categories.find((c) => c.id === "offline");

  assert.ok(relayCat);
  assert.equal(relayCat.autoFixable, true);
  assert.equal(relayCat.items[0].entityId, "light.d1_relay_1");
  assert.equal(relayCat.items[0].devHasAutoOff, true);

  assert.ok(mmCat);
  assert.equal(mmCat.items[0].deviceId, "mis_1");
  assert.equal(mmCat.items[0].matchedAreaName, "客厅");

  assert.ok(offCat);
  assert.equal(offCat.items[0].deviceId, "ghost_1");
  assert.equal(offCat.items[0].staleUnknown, true);
});

test("UndoManager restores disabled_by when reverting device disable, and YAML sync supports name_zh/room_slug", async () => {
  const undo = new UndoManager(5);
  const calls = [];
  const mockHass = {
    async callWS(msg) {
      calls.push(msg);
      return {};
    },
  };
  undo.push({
    label: "Disable Ghost",
    devices: [{ device_id: "ghost_1", name_by_user: "旧开关", area_id: "study", labels: [], disabled_by: null }],
    entities: [],
    exposes: [],
  });
  await undo.undoLast(mockHass, true);
  assert.equal(calls[0].disabled_by, null);
  assert.equal(calls[0].area_id, "study");

  // YAML ledger compatibility (name_zh + room_slug)
  const diff = computeYamlDiff({
    parsedDevices: [
      {
        device_id: "d1",
        name_zh: "书房墙壁开关",
        room_slug: "study",
        entities: [{ entity_id: "event.d1_left", name_zh: "左键", labels: ["wireless_ctrl"] }],
      },
    ],
    devices: [{ id: "d1", name_by_user: "Old Name", area_id: null, labels: [] }],
    entities: [{ entity_id: "event.d1_left", device_id: "d1", name: null, labels: [], aliases: [], hidden_by: null }],
    areas: [{ area_id: "study", name: "书房" }],
    labels: [{ label_id: "wireless_ctrl", name: "无线控制" }],
    exposedMap: {},
    exposeApiSupported: true,
  });
  assert.equal(diff.diffs.length, 1);
  assert.equal(diff.diffs[0].devicePatch.name_by_user, "书房墙壁开关");
  assert.equal(diff.diffs[0].devicePatch.area_id, "study");
  assert.equal(diff.diffs[0].entityPatches[0].name, "左键");
});

test("Matter button events, water_heater, humidifier formatting, and enriched AI prompt work properly", () => {
  assert.equal(formatEventType("initial_press", "zh"), "按下（单击）");
  assert.equal(formatEventType("short_release", "zh"), "短按松开");
  assert.equal(formatEventType("multi_press_2", "zh"), "双击");
  assert.equal(formatEventType("multi_press_3", "zh"), "三击");
  assert.equal(formatEventType("multi_press_3", "en"), "multi press 3");

  const wh = formatEntityState({
    domain: "water_heater",
    state: "gas",
    attributes: { temperature: 45 },
    lang: "zh",
  });
  assert.equal(wh.text, "加热 45°C");
  assert.equal(wh.iconName, "flame");

  const hum = formatEntityState({
    domain: "humidifier",
    state: "on",
    attributes: { humidity: 55 },
    lang: "zh",
  });
  assert.equal(hum.text, "运行中 55%");

  const prompt = buildAiPrompt({
    devicesPayload: [
      {
        device_id: "d1",
        current_name: "Wall Switch D1",
        area_name: "书房",
        device_role: "双键开关",
        room_siblings: ["书房吸顶灯"],
        entities: [{ entity_id: "light.d1_1", is_relay: true }],
      },
    ],
    areas: [{ area_id: "study", name: "书房" }],
    labels: [{ label_id: "always_on_guard", name: "常供电勿关" }],
    lang: "zh",
  });
  assert.ok(prompt.includes("is_relay"));
  assert.ok(prompt.includes("room_siblings"));
});
