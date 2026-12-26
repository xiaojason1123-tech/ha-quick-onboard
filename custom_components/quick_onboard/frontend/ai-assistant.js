/**
 * Quick Onboard — Pure-frontend Home Assistant Conversation / AI Agent helper.
 * Discovers HA conversation agents via WS, prompts for strict JSON naming/tagging
 * suggestions, validates outputs against existing HA registries, and builds a
 * safe before/after Diff preview (never auto-writes without explicit approval).
 */

import { getDomain, isIdentifyEntity, pickPrimaryEntity } from "./constants.js";

const AGENT_STORAGE_KEY = "quick_onboard_ai_agent_id";

export function isBuiltInRuleAgent(agentId) {
  const id = String(agentId || "").toLowerCase();
  return id === "conversation.home_assistant" || id === "homeassistant" || id === "conversation.homeassistant";
}

export function getSavedAgentId() {
  try {
    return typeof localStorage !== "undefined" ? localStorage.getItem(AGENT_STORAGE_KEY) || "" : "";
  } catch (_err) {
    return "";
  }
}

export function saveAgentId(agentId) {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(AGENT_STORAGE_KEY, String(agentId || ""));
    }
  } catch (_err) {}
}

/**
 * Discover available HA Conversation agents purely from frontend WS.
 * LLM agents are sorted before the built-in Home Assistant rule agent.
 */
export async function fetchConversationAgents(hass) {
  if (!hass?.callWS) return [];
  let agents = [];

  try {
    const res = await hass.callWS({ type: "conversation/agent/list" });
    if (Array.isArray(res?.agents)) {
      agents = res.agents.map((a) => ({
        id: a.id,
        name: a.name || a.id,
        isBuiltIn: isBuiltInRuleAgent(a.id),
      }));
    }
  } catch (_err) {
    // Graceful fallback to assist_pipeline list
    try {
      const res = await hass.callWS({ type: "assist_pipeline/pipeline/list" });
      const seen = new Set();
      for (const p of res?.pipelines || []) {
        if (p.conversation_engine && !seen.has(p.conversation_engine)) {
          seen.add(p.conversation_engine);
          agents.push({
            id: p.conversation_engine,
            name: p.name || p.conversation_engine,
            isBuiltIn: isBuiltInRuleAgent(p.conversation_engine),
          });
        }
      }
    } catch (_err2) {}
  }

  return agents.sort((a, b) => Number(a.isBuiltIn) - Number(b.isBuiltIn));
}

/**
 * Build a compact, low-token structured JSON prompt for 1..N devices.
 */
export function buildAiPrompt({ devicesPayload, areas, labels, lang = "zh" }) {
  const areaList = (areas || []).map((a) => a.name).join(", ");
  const labelList = (labels || []).map((l) => `${l.label_id}(${l.name})`).join(", ");
  const languageHint = lang === "en" ? "English" : "Simplified Chinese (简体中文)";

  const compactDevices = devicesPayload.map((item) => ({
    device_id: item.device_id,
    current_name: item.current_name,
    area_name: item.area_name || "",
    manufacturer: item.manufacturer || "",
    model: item.model || "",
    ...(item.device_role ? { role: item.device_role } : {}),
    ...(Array.isArray(item.room_siblings) && item.room_siblings.length > 0
      ? { room_siblings: item.room_siblings.slice(0, 8) }
      : {}),
    entities: (item.entities || []).map((e) => ({
      domain: getDomain(e.entity_id),
      original_name: e.original_name || "",
      state: e.state || "",
      ...(e.is_relay ? { is_relay: true } : {}),
    })),
  }));

  return [
    `You are a Home Assistant smart-home organization expert. Reply with STRICT JSON ONLY (no markdown, no explanation).`,
    `Task: Polish concise, natural ${languageHint} device names, optional spoken aliases (0-2), matching label IDs (ONLY from allowed_labels), and boolean assist_expose.`,
    `Rules:`,
    `1. Keep the room prefix if area_name is provided; match room_siblings numbering style (avoid duplicates or redundant words like "Lightbulb", "Dimmer", or brand names).`,
    `2. NEVER invent label IDs; only pick from allowed_labels.`,
    `3. Set assist_expose=false and NEVER assign auto-off labels to wall_switch relays (is_relay=true), battery/diagnostic sensors, or hubs.`,
    `4. Return schema: {"suggestions":[{"device_id":"...","name":"...","labels":["label_id"],"aliases":["..."],"assist_expose":true,"reason":"short reason"}]}`,
    `allowed_areas: [${areaList}]`,
    `allowed_labels: [${labelList}]`,
    `devices: ${JSON.stringify(compactDevices)}`,
  ].join("\n");
}

/**
 * Extract the first valid JSON object/array from an LLM text response
 * (tolerates ```json code fences and surrounding prose).
 */
export function extractJsonFromText(rawText) {
  const text = String(rawText || "").trim();
  if (!text) throw new Error("Empty response from AI agent");

  // 1. Direct parse
  try {
    return JSON.parse(text);
  } catch (_err) {}

  // 2. Markdown code block
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    try {
      return JSON.parse(fenceMatch[1].trim());
    } catch (_err) {}
  }

  // 3. Balanced first {...} or [...] slice
  const firstObj = text.indexOf("{");
  const lastObj = text.lastIndexOf("}");
  if (firstObj !== -1 && lastObj > firstObj) {
    try {
      return JSON.parse(text.slice(firstObj, lastObj + 1));
    } catch (_err) {}
  }

  const firstArr = text.indexOf("[");
  const lastArr = text.lastIndexOf("]");
  if (firstArr !== -1 && lastArr > firstArr) {
    try {
      return JSON.parse(text.slice(firstArr, lastArr + 1));
    } catch (_err) {}
  }

  throw new Error("Could not parse JSON from AI agent response");
}

/**
 * Validate and sanitize parsed AI suggestions against actual HA registries.
 */
export function sanitizeAiSuggestions(parsed, { allowedDeviceIds, validLabelIds, areas }) {
  const list = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.suggestions)
    ? parsed.suggestions
    : [];

  const areaByName = new Map(
    (areas || []).map((a) => [String(a.name || "").trim().toLowerCase(), a.area_id])
  );

  const results = [];
  const seen = new Set();

  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const did = String(item.device_id || "").trim();
    if (!did || !allowedDeviceIds.has(did) || seen.has(did)) continue;
    seen.add(did);

    const name = typeof item.name === "string" ? item.name.trim() : "";
    const labels = Array.isArray(item.labels)
      ? item.labels.map((x) => String(x).trim()).filter((lid) => validLabelIds.has(lid))
      : null;
    const aliases = Array.isArray(item.aliases)
      ? item.aliases.map((x) => String(x).trim()).filter(Boolean).slice(0, 4)
      : null;
    const areaId =
      typeof item.area_name === "string" && item.area_name.trim()
        ? areaByName.get(item.area_name.trim().toLowerCase()) || null
        : null;
    const assistExpose = typeof item.assist_expose === "boolean" ? item.assist_expose : null;
    const reason = typeof item.reason === "string" ? item.reason.trim().slice(0, 80) : "";

    results.push({
      device_id: did,
      name,
      area_id: areaId,
      labels,
      aliases,
      assist_expose: assistExpose,
      reason,
    });
  }

  return results;
}

/**
 * Call HA conversation agent purely from frontend WS with timeout and fallback.
 */
export async function requestAiSuggestions({
  hass,
  agentId,
  devicesPayload,
  areas,
  labels,
  lang = "zh",
  timeoutMs = 25000,
}) {
  if (!hass?.callWS) throw new Error("Home Assistant WebSocket unavailable");
  if (!devicesPayload || devicesPayload.length === 0) return [];

  const prompt = buildAiPrompt({ devicesPayload, areas, labels, lang });

  const invoke = async () => {
    // Primary: native HA conversation/process WS command
    try {
      const msg = { type: "conversation/process", text: prompt };
      if (agentId) msg.agent_id = agentId;
      if (lang) msg.language = lang === "zh" ? "zh-Hans" : "en";
      const res = await hass.callWS(msg);
      const speech = res?.response?.speech?.plain?.speech;
      if (typeof speech === "string" && speech.trim()) return speech;
    } catch (_wsErr) {
      // Fallback: call_service conversation.process with return_response=true
      const serviceData = { text: prompt };
      if (agentId) serviceData.agent_id = agentId;
      const res = await hass.callWS({
        type: "call_service",
        domain: "conversation",
        service: "process",
        service_data: serviceData,
        return_response: true,
      });
      const speech =
        res?.response?.response?.speech?.plain?.speech ||
        res?.response?.speech?.plain?.speech;
      if (typeof speech === "string" && speech.trim()) return speech;
      throw _wsErr;
    }
    throw new Error("AI agent returned an empty speech payload");
  };

  let timerId;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => reject(new Error("AI request timed out")), timeoutMs);
  });

  let rawSpeech;
  try {
    rawSpeech = await Promise.race([invoke(), timeoutPromise]);
  } finally {
    clearTimeout(timerId);
  }

  const parsed = extractJsonFromText(rawSpeech);
  return sanitizeAiSuggestions(parsed, {
    allowedDeviceIds: new Set(devicesPayload.map((d) => d.device_id)),
    validLabelIds: new Set((labels || []).map((l) => l.label_id)),
    areas,
  });
}

/**
 * Build user-reviewable before/after Diff cards comparing current devices against AI suggestions.
 */
export function buildAiDiffPreview({
  suggestions,
  devicesById,
  entitiesByDeviceId,
  exposedMap,
  areas,
  labels,
  states = null,
}) {
  const areaNameOf = (id) => (areas || []).find((a) => a.area_id === id)?.name || "";
  const labelNameOf = (id) => (labels || []).find((l) => l.label_id === id)?.name || id;
  const diffs = [];

  for (const sug of suggestions || []) {
    const dev = devicesById.get(sug.device_id);
    if (!dev) continue;

    const ents = (entitiesByDeviceId.get(dev.id) || []).filter(
      (e) => !e.disabled_by && !isIdentifyEntity(e, states)
    );
    const primary = pickPrimaryEntity(ents, states) || ents[0] || null;
    const curName = dev.name_by_user || dev.name || dev.id;
    const changes = [];

    if (sug.name && sug.name !== curName) {
      changes.push({ field: "name", oldVal: curName, newVal: sug.name });
    }
    if (sug.area_id && sug.area_id !== (dev.area_id || "")) {
      changes.push({
        field: "area",
        oldVal: areaNameOf(dev.area_id) || "—",
        newVal: areaNameOf(sug.area_id),
      });
    }
    if (Array.isArray(sug.labels) && sug.labels.length > 0) {
      const curLabels = new Set([...(dev.labels || []), ...(primary?.labels || [])]);
      const added = sug.labels.filter((lid) => !curLabels.has(lid));
      if (added.length > 0) {
        changes.push({
          field: "labels",
          oldVal: Array.from(curLabels).map(labelNameOf).join(", ") || "—",
          newVal: Array.from(new Set([...curLabels, ...added])).map(labelNameOf).join(", "),
        });
      }
    }
    if (Array.isArray(sug.aliases) && sug.aliases.length > 0 && primary) {
      const curAliases = Array.isArray(primary.aliases) ? primary.aliases : [];
      const nextAliases = Array.from(new Set([...curAliases, ...sug.aliases]));
      if (nextAliases.length !== curAliases.length) {
        changes.push({
          field: "aliases",
          oldVal: curAliases.join(", ") || "—",
          newVal: nextAliases.join(", "),
        });
      }
    }
    if (typeof sug.assist_expose === "boolean" && primary) {
      const curExpose = Boolean(exposedMap?.[primary.entity_id]?.conversation);
      if (curExpose !== sug.assist_expose) {
        changes.push({
          field: "assist",
          oldVal: curExpose ? "ON" : "OFF",
          newVal: sug.assist_expose ? "ON" : "OFF",
        });
      }
    }

    if (changes.length > 0) {
      diffs.push({
        deviceId: dev.id,
        currentName: curName,
        suggestion: sug,
        changes,
        checked: true,
      });
    }
  }

  return diffs;
}
