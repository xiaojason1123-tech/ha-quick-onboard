/**
 * Quick Onboard — Smart Whole-Home Health Audit Engine.
 * Scans visible devices/entities for 6 actionable hygiene & reliability issues
 * and produces safe, undoable one-click fix plans.
 */

import {
  ALWAYS_ON_LABEL_RE,
  AUTO_OFF_LABEL_RE,
  getDomain,
  isIdentifyEntity,
  isPrimaryControllable,
  isRelayLikeEntity,
  isWallSwitchOrPanelDevice,
} from "./constants.js";
import { detectAreaNameMismatch } from "./smart-engine.js";

const REDUNDANT_ENTITY_NAME_RE =
  /^(lightbulb|dimmer|wall\s*switch|switch|curtain|blind|light|lamp|outlet|plug)(\s*\d*)?$/i;

const DIAGNOSTIC_ENTITY_RE =
  /(battery|rssi|lqi|linkquality|signal|voltage|uptime|diagnostic|identify|电量|信号)/i;

/**
 * Run all 9 audit checks on the provided scoped devices.
 */
export function runSmartAudit({
  devices,
  entities,
  areas = [],
  states = {},
  exposedMap = {},
  exposeApiSupported = true,
}) {
  const entitiesByDevice = new Map();
  for (const e of entities || []) {
    if (!e.device_id) continue;
    if (!entitiesByDevice.has(e.device_id)) entitiesByDevice.set(e.device_id, []);
    entitiesByDevice.get(e.device_id).push(e);
  }

  const areaById = new Map((areas || []).map((a) => [a.area_id, a]));
  const visibleIds = new Set((devices || []).map((d) => d.id));

  // 1. Unhidden Identify buttons
  const unhiddenIdentifies = [];
  // 2. Duplicate device names
  const nameBuckets = new Map();
  // 3. Risky or diagnostic entities exposed to Assist
  const riskyAssist = [];
  // 4. Redundant generic entity names on single-primary devices
  const redundantNames = [];
  // 5. Offline / unavailable / stale unknown devices
  const offlineDevices = [];
  // 6. Low battery (<20%) devices
  const lowBatteryDevices = [];
  // 7. Unprotected or conflicting always-on relays (wall switches / panels / multi-entity devices)
  const unprotectedRelays = [];
  // 8. Cross-area device name prefix mismatches
  const areaMismatches = [];

  for (const dev of devices || []) {
    const devName = (dev.name_by_user || dev.name || "").trim();
    if (devName) {
      const key = devName.toLowerCase();
      if (!nameBuckets.has(key)) nameBuckets.set(key, []);
      nameBuckets.get(key).push(dev);
    }

    const devArea = dev.area_id ? areaById.get(dev.area_id) : null;
    if (devArea && devName && areas.length > 0) {
      const mismatch = detectAreaNameMismatch(devName, devArea.name, areas);
      if (mismatch) {
        areaMismatches.push({
          deviceId: dev.id,
          deviceName: devName,
          areaName: devArea.name,
          matchedAreaName: mismatch.matchedAreaName,
        });
      }
    }

    const devEnts = (entitiesByDevice.get(dev.id) || []).filter((e) => !e.disabled_by);
    const primaries = devEnts.filter((e) => isPrimaryControllable(e, states));
    const isWallSwitch = isWallSwitchOrPanelDevice(dev, devEnts, states);
    const devHasAutoOff = (dev.labels || []).some((lid) => AUTO_OFF_LABEL_RE.test(lid));

    // Check Identify buttons
    for (const e of devEnts) {
      if (isIdentifyEntity(e, states) && !e.hidden_by) {
        unhiddenIdentifies.push({
          deviceId: dev.id,
          deviceName: devName || dev.id,
          entityId: e.entity_id,
        });
      }
    }

    // Check always-on relay protection conflicts (including Matter light.* relays)
    for (const e of devEnts) {
      if (!isRelayLikeEntity(e, dev, devEnts, states)) continue;
      const entLabels = e.labels || [];
      const allLabels = [...(dev.labels || []), ...entLabels];
      const hasAlwaysOn = allLabels.some((lid) => ALWAYS_ON_LABEL_RE.test(lid));
      const hasAutoOff = allLabels.some((lid) => AUTO_OFF_LABEL_RE.test(lid));

      if (hasAlwaysOn && (hasAutoOff || (isWallSwitch && !e.hidden_by))) {
        unprotectedRelays.push({
          deviceId: dev.id,
          deviceName: devName || dev.id,
          entityId: e.entity_id,
          reason: hasAutoOff ? (devHasAutoOff ? "device_auto_off_conflict" : "auto_off_conflict") : "unhidden_relay",
          devHasAutoOff,
        });
      }
    }

    // Check risky Assist exposure
    if (exposeApiSupported) {
      for (const e of devEnts) {
        const isExposed = Boolean(exposedMap?.[e.entity_id]?.conversation);
        if (!isExposed) continue;
        const allLabels = [...(dev.labels || []), ...(e.labels || [])];
        const isAlwaysOn = allLabels.some((lid) => ALWAYS_ON_LABEL_RE.test(lid));
        const isDiag =
          e.hidden_by ||
          isIdentifyEntity(e, states) ||
          e.entity_category === "diagnostic" ||
          (getDomain(e.entity_id) === "sensor" &&
            DIAGNOSTIC_ENTITY_RE.test(`${e.entity_id} ${e.original_name || ""} ${e.name || ""}`));

        if (isAlwaysOn || isDiag) {
          riskyAssist.push({
            deviceId: dev.id,
            deviceName: devName || dev.id,
            entityId: e.entity_id,
            reason: isAlwaysOn ? "always_on" : "diagnostic",
          });
        }
      }
    }

    // Check redundant single-primary entity name
    if (primaries.length === 1) {
      const p = primaries[0];
      const explicitName = String(p.name || "").trim();
      if (explicitName && REDUNDANT_ENTITY_NAME_RE.test(explicitName)) {
        redundantNames.push({
          deviceId: dev.id,
          deviceName: devName || dev.id,
          entityId: p.entity_id,
          entityName: explicitName,
        });
      }
    }

    // Check offline (all primary controllable entities unavailable, OR stateful switches/lights all unknown)
    const primaryStates = primaries
      .map((e) => ({ domain: getDomain(e.entity_id), state: states?.[e.entity_id]?.state }))
      .filter((x) => typeof x.state === "string");
    const allUnavailable =
      primaryStates.length > 0 && primaryStates.every((x) => x.state === "unavailable");
    const statefulPrimaries = primaryStates.filter((x) =>
      ["switch", "light", "cover", "climate", "water_heater"].includes(x.domain)
    );
    const allStaleUnknown =
      statefulPrimaries.length > 0 &&
      statefulPrimaries.length === primaryStates.length &&
      statefulPrimaries.every((x) => x.state === "unknown");
    if (allUnavailable || allStaleUnknown) {
      offlineDevices.push({
        deviceId: dev.id,
        deviceName: devName || dev.id,
        staleUnknown: allStaleUnknown,
      });
    }

    // Check low battery (<20%)
    for (const e of devEnts) {
      if (getDomain(e.entity_id) !== "sensor") continue;
      const st = states?.[e.entity_id];
      if (!st) continue;
      const isBat =
        st.attributes?.device_class === "battery" ||
        (/battery|电量/i.test(`${e.entity_id} ${e.original_name || ""}`) &&
          st.attributes?.unit_of_measurement === "%");
      if (!isBat) continue;
      const num = Number(st.state);
      if (Number.isFinite(num) && num >= 0 && num < 20) {
        lowBatteryDevices.push({
          deviceId: dev.id,
          deviceName: devName || dev.id,
          entityId: e.entity_id,
          battery: Math.round(num),
        });
        break;
      }
    }
  }

  // Collect duplicate devices
  const duplicates = [];
  for (const [, list] of nameBuckets.entries()) {
    if (list.length > 1) {
      for (const dev of list) {
        if (visibleIds.has(dev.id)) {
          duplicates.push({
            deviceId: dev.id,
            deviceName: dev.name_by_user || dev.name || dev.id,
          });
        }
      }
    }
  }

  const categories = [
    {
      id: "unprotected_relay",
      severity: "high",
      autoFixable: true,
      items: unprotectedRelays,
    },
    {
      id: "risky_assist",
      severity: "high",
      autoFixable: true,
      items: riskyAssist,
    },
    {
      id: "area_mismatch",
      severity: "medium",
      autoFixable: false,
      items: areaMismatches,
    },
    {
      id: "unhidden_identify",
      severity: "medium",
      autoFixable: true,
      items: unhiddenIdentifies,
    },
    {
      id: "redundant_name",
      severity: "medium",
      autoFixable: true,
      items: redundantNames,
    },
    {
      id: "duplicate_name",
      severity: "medium",
      autoFixable: false,
      items: duplicates,
    },
    {
      id: "low_battery",
      severity: "medium",
      autoFixable: false,
      items: lowBatteryDevices,
    },
    {
      id: "offline",
      severity: "info",
      autoFixable: false,
      items: offlineDevices,
    },
  ].filter((cat) => cat.items.length > 0);

  const totalCount = categories.reduce((acc, c) => acc + c.items.length, 0);
  const highCount = categories
    .filter((c) => c.severity === "high")
    .reduce((acc, c) => acc + c.items.length, 0);

  return {
    categories,
    totalCount,
    highCount,
  };
}
