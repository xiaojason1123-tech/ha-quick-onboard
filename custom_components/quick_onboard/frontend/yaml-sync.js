/**
 * Quick Onboard — YAML Inventory Bidirectional Sync (Export + Zero-Dep Parser + Diff).
 * - Exports clean standard devices.yaml (backwards compatible with v0.1.0, adds optional floor_name)
 * - Parses devices.yaml purely in frontend with zero dependencies
 * - Computes field-level diffs against live HA registries (entity_id renames default UNCHECKED)
 */

import { PANEL_VERSION } from "./constants.js";
import { transliterateToSlug } from "./smart-engine.js";

export function yamlScalar(val) {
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

export function yamlInlineList(items) {
  return `[${items.map((x) => yamlScalar(x)).join(", ")}]`;
}

export function generateDevicesYaml({
  devices,
  entitiesByDevice,
  areasById,
  floorsById,
  exposedMap,
  exposeApiSupported,
  getIntegrationDomain,
  isDeviceNeedsSetup,
}) {
  const lines = [
    `# Exported by Quick Onboard v${PANEL_VERSION}`,
    `# Generated at: ${new Date().toISOString()}`,
    `# Total devices: ${devices.length}`,
    "",
    "devices:",
  ];

  for (const d of devices) {
    const area = areasById.get(d.area_id) || null;
    const floor = area?.floor_id ? floorsById?.get(area.floor_id) || null : null;
    const displayName = d.name_by_user || d.name || d.id;
    const integration = getIntegrationDomain(d) || "unknown";
    const status = isDeviceNeedsSetup(d) ? "pending" : "registered";
    const ents = (entitiesByDevice.get(d.id) || []).filter((e) => !e.disabled_by);

    lines.push(`  - device_id: ${yamlScalar(d.id)}`);
    lines.push(`    name: ${yamlScalar(displayName)}`);
    if (d.manufacturer) lines.push(`    manufacturer: ${yamlScalar(d.manufacturer)}`);
    if (d.model) lines.push(`    model: ${yamlScalar(d.model)}`);
    lines.push(`    integration: ${yamlScalar(integration)}`);
    if (floor?.name) lines.push(`    floor_name: ${yamlScalar(floor.name)}`);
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
        if (exposeApiSupported) {
          lines.push(`        assist_exposed: ${Boolean(exposedMap?.[e.entity_id]?.conversation)}`);
        }
        if (e.hidden_by) lines.push("        hidden: true");
      }
    }
    lines.push("");
  }
  return lines.join("\n");
}

function parseScalarValue(raw) {
  const s = String(raw || "").trim();
  if (s === "" || s === "null" || s === "~") return null;
  if (s === "true") return true;
  if (s === "false") return false;
  if (s.startsWith('"') && s.endsWith('"')) {
    try {
      return JSON.parse(s);
    } catch (_err) {
      return s.slice(1, -1);
    }
  }
  if (s.startsWith("'") && s.endsWith("'")) {
    return s.slice(1, -1).replace(/''/g, "'");
  }
  if (s.startsWith("[") && s.endsWith("]")) {
    const inner = s.slice(1, -1).trim();
    if (!inner) return [];
    const items = [];
    let cur = "";
    let inQuote = null;
    for (let i = 0; i < inner.length; i += 1) {
      const ch = inner[i];
      if (inQuote) {
        if (ch === "\\" && inQuote === '"' && i + 1 < inner.length) {
          cur += ch + inner[i + 1];
          i += 1;
        } else if (ch === inQuote) {
          cur += ch;
          inQuote = null;
        } else {
          cur += ch;
        }
      } else if (ch === '"' || ch === "'") {
        inQuote = ch;
        cur += ch;
      } else if (ch === ",") {
        items.push(parseScalarValue(cur));
        cur = "";
      } else {
        cur += ch;
      }
    }
    if (cur.trim()) items.push(parseScalarValue(cur));
    return items.filter((x) => x !== null && x !== undefined).map((x) => String(x));
  }
  return s;
}

function splitKeyValue(line) {
  let inQuote = null;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuote) {
      if (ch === "\\" && inQuote === '"') i += 1;
      else if (ch === inQuote) inQuote = null;
    } else if (ch === '"' || ch === "'") {
      inQuote = ch;
    } else if (ch === ":" && (i + 1 === line.length || /\s/.test(line[i + 1]))) {
      return [line.slice(0, i).trim(), line.slice(i + 1).trim()];
    }
  }
  return null;
}

/**
 * Zero-dependency parser tailored for Quick Onboard devices.yaml files.
 */
export function parseDevicesYaml(yamlText) {
  const lines = String(yamlText || "").replace(/\r\n/g, "\n").split("\n");
  const devices = [];
  let inDevices = false;
  let currentDev = null;
  let currentEnt = null;
  let listTarget = null; // { obj, key, indent }

  for (let idx = 0; idx < lines.length; idx += 1) {
    const rawLine = lines[idx];
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const indent = rawLine.length - rawLine.trimStart().length;

    if (indent === 0) {
      listTarget = null;
      if (trimmed === "devices:") {
        inDevices = true;
        continue;
      }
      if (trimmed === "devices: []") {
        return { devices: [] };
      }
      inDevices = false;
      continue;
    }

    if (!inDevices) continue;

    // Handle multi-line list items under labels / aliases
    if (listTarget && indent >= listTarget.indent && trimmed.startsWith("- ")) {
      listTarget.obj[listTarget.key].push(String(parseScalarValue(trimmed.slice(2))));
      continue;
    }
    if (listTarget && indent < listTarget.indent) {
      listTarget = null;
    }

    // Device item start (indent 2: "  - ...")
    if (indent <= 3 && trimmed.startsWith("- ")) {
      currentDev = { entities: [] };
      currentEnt = null;
      devices.push(currentDev);
      const kv = splitKeyValue(trimmed.slice(2));
      if (kv) currentDev[kv[0]] = parseScalarValue(kv[1]);
      continue;
    }

    if (!currentDev) continue;

    // Entity item start (indent >= 6: "      - entity_id: ...")
    if (indent >= 6 && trimmed.startsWith("- ")) {
      currentEnt = {};
      currentDev.entities.push(currentEnt);
      const kv = splitKeyValue(trimmed.slice(2));
      if (kv) currentEnt[kv[0]] = parseScalarValue(kv[1]);
      continue;
    }

    const kv = splitKeyValue(trimmed);
    if (!kv) continue;
    const [key, valRaw] = kv;

    // Entity fields (indent >= 8)
    if (currentEnt && indent >= 8) {
      if (valRaw === "" && (key === "labels" || key === "aliases")) {
        currentEnt[key] = [];
        listTarget = { obj: currentEnt, key, indent: indent + 1 };
      } else {
        currentEnt[key] = parseScalarValue(valRaw);
      }
      continue;
    }

    // Device fields (indent 4..5)
    currentEnt = null;
    if (key === "entities") {
      currentDev.entities = valRaw === "[]" ? [] : [];
      continue;
    }
    if (valRaw === "" && key === "labels") {
      currentDev.labels = [];
      listTarget = { obj: currentDev, key: "labels", indent: indent + 1 };
    } else {
      currentDev[key] = parseScalarValue(valRaw);
    }
  }

  if (devices.length === 0 && !/devices:\s*(\[\])?/.test(String(yamlText || ""))) {
    throw new Error("Missing top-level 'devices:' section in YAML");
  }

  return { devices };
}

function sameStringSet(a, b) {
  const sa = new Set(a || []);
  const sb = new Set(b || []);
  if (sa.size !== sb.size) return false;
  for (const x of sa) if (!sb.has(x)) return false;
  return true;
}

/**
 * Compare parsed YAML devices against live HA registries and compute safe, reviewable diffs.
 */
export function computeYamlDiff({
  parsedDevices,
  devices,
  entities,
  areas,
  labels,
  exposedMap,
  exposeApiSupported,
}) {
  const deviceById = new Map((devices || []).map((d) => [d.id, d]));
  const areaById = new Map((areas || []).map((a) => [a.area_id, a]));
  const areaByName = new Map(
    (areas || []).map((a) => [String(a.name || "").trim().toLowerCase(), a])
  );
  const areaBySlug = new Map(
    (areas || [])
      .map((a) => [transliterateToSlug(a.name || ""), a])
      .filter(([slug]) => Boolean(slug))
  );
  const validLabels = new Set((labels || []).map((l) => l.label_id));

  const entitiesByDevice = new Map();
  const entityById = new Map();
  for (const e of entities || []) {
    entityById.set(e.entity_id, e);
    if (e.device_id) {
      if (!entitiesByDevice.has(e.device_id)) entitiesByDevice.set(e.device_id, []);
      entitiesByDevice.get(e.device_id).push(e);
    }
  }

  const diffs = [];
  const unmatched = [];

  for (const yd of parsedDevices || []) {
    const liveDev = deviceById.get(yd.device_id);
    if (!liveDev) {
      unmatched.push(yd.device_id || yd.name || "unknown");
      continue;
    }

    const changes = [];
    const devicePatch = {};
    const entityPatches = [];
    let hasEntityIdRename = false;

    const liveName = liveDev.name_by_user || liveDev.name || "";
    const yamlDevName = typeof yd.name === "string" ? yd.name : typeof yd.name_zh === "string" ? yd.name_zh : null;
    if (typeof yamlDevName === "string" && yamlDevName.trim() && yamlDevName.trim() !== liveName) {
      devicePatch.name_by_user = yamlDevName.trim();
      changes.push({ field: "name", oldVal: liveName, newVal: yamlDevName.trim() });
    }

    // Resolve target area_id (explicit area_id, area_name, or room_slug)
    let targetAreaId = null;
    if (yd.area_id && areaById.has(yd.area_id)) {
      targetAreaId = yd.area_id;
    } else if (yd.area_name && areaByName.has(String(yd.area_name).trim().toLowerCase())) {
      targetAreaId = areaByName.get(String(yd.area_name).trim().toLowerCase()).area_id;
    } else if (yd.room_slug && areaBySlug.has(String(yd.room_slug).trim().toLowerCase())) {
      targetAreaId = areaBySlug.get(String(yd.room_slug).trim().toLowerCase()).area_id;
    }
    if (targetAreaId && targetAreaId !== (liveDev.area_id || "")) {
      devicePatch.area_id = targetAreaId;
      changes.push({
        field: "area",
        oldVal: areaById.get(liveDev.area_id)?.name || "—",
        newVal: areaById.get(targetAreaId)?.name || targetAreaId,
      });
    }

    if (Array.isArray(yd.labels)) {
      const nextLabels = yd.labels.filter((lid) => validLabels.has(lid));
      if (!sameStringSet(liveDev.labels || [], nextLabels)) {
        devicePatch.labels = nextLabels;
        changes.push({
          field: "labels",
          oldVal: (liveDev.labels || []).join(", ") || "—",
          newVal: nextLabels.join(", ") || "—",
        });
      }
    }

    // Match entities
    const liveEnts = (entitiesByDevice.get(liveDev.id) || []).filter((e) => !e.disabled_by);
    for (let i = 0; i < (yd.entities || []).length; i += 1) {
      const ye = yd.entities[i];
      if (!ye?.entity_id) continue;
      let liveEnt = entityById.get(ye.entity_id);
      let isRename = false;

      // If exact entity_id not found, try positional single-domain match to detect rename
      if (!liveEnt && liveEnts.length === yd.entities.length && liveEnts[i]) {
        const yDom = String(ye.entity_id).split(".")[0];
        const lDom = String(liveEnts[i].entity_id).split(".")[0];
        if (yDom === lDom) {
          liveEnt = liveEnts[i];
          isRename = true;
        }
      }
      if (!liveEnt) continue;

      const patch = {
        entity_id: liveEnt.entity_id,
        new_entity_id: isRename ? ye.entity_id : null,
      };
      let entChanged = false;

      if (isRename) {
        hasEntityIdRename = true;
        entChanged = true;
        changes.push({
          field: "entity_id",
          oldVal: liveEnt.entity_id,
          newVal: ye.entity_id,
          isEntityIdChange: true,
        });
      }

      const yamlEntName = typeof ye.name === "string" ? ye.name : typeof ye.name_zh === "string" ? ye.name_zh : null;
      if (typeof yamlEntName === "string" && yamlEntName !== (liveEnt.name || "")) {
        patch.name = yamlEntName;
        entChanged = true;
        changes.push({
          field: `${liveEnt.entity_id} name`,
          oldVal: liveEnt.name || "—",
          newVal: yamlEntName || "—",
        });
      }

      if (Array.isArray(ye.aliases) && !sameStringSet(liveEnt.aliases || [], ye.aliases)) {
        patch.aliases = ye.aliases;
        entChanged = true;
        changes.push({
          field: `${liveEnt.entity_id} aliases`,
          oldVal: (liveEnt.aliases || []).join(", ") || "—",
          newVal: ye.aliases.join(", ") || "—",
        });
      }

      if (Array.isArray(ye.labels)) {
        const nextEntLabels = ye.labels.filter((lid) => validLabels.has(lid));
        if (!sameStringSet(liveEnt.labels || [], nextEntLabels)) {
          patch.labels = nextEntLabels;
          entChanged = true;
          changes.push({
            field: `${liveEnt.entity_id} labels`,
            oldVal: (liveEnt.labels || []).join(", ") || "—",
            newVal: nextEntLabels.join(", ") || "—",
          });
        }
      }

      const targetHidden = Boolean(ye.hidden);
      if (targetHidden !== Boolean(liveEnt.hidden_by)) {
        patch.hidden_by = targetHidden ? "user" : null;
        entChanged = true;
        changes.push({
          field: `${liveEnt.entity_id} hidden`,
          oldVal: liveEnt.hidden_by ? "true" : "false",
          newVal: targetHidden ? "true" : "false",
        });
      }

      if (exposeApiSupported && typeof ye.assist_exposed === "boolean") {
        const liveExpose = Boolean(exposedMap?.[liveEnt.entity_id]?.conversation);
        if (ye.assist_exposed !== liveExpose) {
          patch.assist_exposed = ye.assist_exposed;
          entChanged = true;
          changes.push({
            field: `${liveEnt.entity_id} Assist`,
            oldVal: liveExpose ? "ON" : "OFF",
            newVal: ye.assist_exposed ? "ON" : "OFF",
          });
        }
      }

      if (entChanged) entityPatches.push(patch);
    }

    if (changes.length > 0) {
      diffs.push({
        deviceId: liveDev.id,
        currentName: liveName,
        devicePatch,
        entityPatches,
        changes,
        hasEntityIdRename,
        // Safe by default: if only/includes entity_id rename, opt-in required for rename
        checked: true,
        allowEntityIdRename: false,
      });
    }
  }

  return { diffs, unmatched };
}
