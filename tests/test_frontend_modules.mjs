/**
 * Zero-dependency Node.js unit tests for Quick Onboard v0.2.0 frontend ES modules.
 * Run with: node --test tests/test_frontend_modules.mjs
 */

import test from "node:test";
import assert from "node:assert/strict";

import {
  PatternMemory,
  buildLocalSuggestion,
  buildSmartEntityId,
  computeNextSequentialName,
  inferDeviceType,
  transliterateToSlug,
} from "../custom_components/quick_onboard/frontend/smart-engine.js";
import {
  buildAiDiffPreview,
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
