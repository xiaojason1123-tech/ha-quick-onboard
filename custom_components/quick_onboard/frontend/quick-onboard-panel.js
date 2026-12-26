/**
 * Quick Onboard v0.3.0 — Zero-dependency native Home Assistant Custom Panel
 * Modular ES Module orchestrator:
 * - Refined card-grid UI with device category badges, hub filtering, live/health indicators & scroll preservation
 * - Room Walk Mode, Multi-Select Batch Workbench (Area / Entity-Safe Labels / Sequential Rename), and Layered Focused Editor
 * - Matter Wall Switch / Smart Panel Relay Guard, Hold-ON Light Locator, Multi-Entity Filter & Quick Key Presets
 * - Hybrid Intelligence: Zero-token local engine (PatternMemory + pinyin fallback) + opt-in HA AI Agent Diff
 * - 9-Point Smart Health Audit + One-Click Fix, Session Undo, Area/Floor/Sensor Management, YAML Bidirectional Sync
 */

import {
  ALWAYS_ON_LABEL_RE,
  AUTO_OFF_LABEL_RE,
  CORE_CONTROLLABLE_DOMAINS,
  LABEL_COLOR_CHOICES,
  VIRTUAL_INTEGRATIONS,
  escapeHtml,
  getDeviceCategory,
  getDomain,
  getDomainIcon,
  getDomainTintClass,
  icon,
  isGenericDeviceName,
  isHubBridgeDevice,
  isIdentifyEntity,
  isOnOffOnlyLight,
  isPrimaryControllable,
  isRelayLikeEntity,
  isWallSwitchOrPanelDevice,
  pickPrimaryEntity,
  resolveColor,
} from "./constants.js";
import {
  COLOR_NAMES,
  DOMAIN_NAMES,
  I18N,
  SEVERITY_META,
  formatDiffField,
  formatDiffValue,
  formatEntityState,
  formatEventType,
  getDomainLabel,
} from "./i18n.js";
import { STYLES } from "./styles.js";
import {
  PatternMemory,
  buildBatchRenamePlan,
  buildLocalSuggestion,
  buildSmartEntityId,
  detectAreaNameMismatch,
  inferDeviceType,
  replaceAreaPrefix,
} from "./smart-engine.js";
import {
  buildAiDiffPreview,
  fetchConversationAgents,
  getSavedAgentId,
  requestAiSuggestions,
  saveAgentId,
} from "./ai-assistant.js";
import { runSmartAudit } from "./audit.js";
import {
  computeYamlDiff,
  generateDevicesYaml,
  parseDevicesYaml,
} from "./yaml-sync.js";
import { UndoManager } from "./undo.js";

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

    // Live HA registries
    this._floors = [];
    this._areas = [];
    this._labels = [];
    this._devices = [];
    this._entities = [];
    this._configEntries = new Map();
    this._exposedMap = {};
    this._exposeApiSupported = true;

    // Engines
    this._patternMemory = new PatternMemory();
    this._undo = new UndoManager(20);
    this._auditResult = { categories: [], totalCount: 0, highCount: 0 };

    // Filter & View state
    this._tab = "needs";
    this._search = "";
    this._integrationFilter = "";
    this._hubFilter = "";
    this._modelFilter = "";
    this._sortBy = "default"; // "default" | "unassigned" | "name"
    this._groupBy = "none"; // "none" | "room" | "model"
    this._hideVirtual = true;
    this._filtersOpen = false;

    // Room Walk Mode
    this._walkAreaId = "";

    // Batch Multi-Select Mode
    this._selectMode = false;
    this._selectedIds = new Set();
    this._batchModal = null; // { kind: "area"|"label"|"rename", ... }

    // Live Event Catcher state
    this._liveEnabled = false;
    this._liveUnsub = null;
    this._liveEvents = [];
    this._editorUnsub = null;
    this._triggeredEntities = new Map(); // entityId -> { detail, timerId }

    // Active hardware test timers
    this._activeTests = new Map();
    this._heldLightIds = new Set();
    this._switchTestConfirmedSession = false;

    // Modals & Editor
    this._editor = null;
    this._editorEntityFilter = "all"; // "all" | "core" | "events" | "sensors" | "hidden"
    this._editorEntitySearch = "";
    this._showIdentifyEntities = false;
    this._showDisabledEntities = false;
    this._saving = false;
    this._confirmDialog = null;
    this._areaModal = null; // { editAreaId: null|string, name, icon, aliases, floorId, labels:Set }
    this._labelModal = null; // { editLabelId: null|string, name, color, icon, description }
    this._manageModal = null; // { tab: "areas" | "labels" }
    this._auditModal = false;
    this._yamlModal = null; // { tab: "export"|"import", scope: "visible"|"done", importText, parsedDiff, parseError }
    this._aiModal = null; // { mode: "editor"|"batch", targetDevices, agents, selectedAgentId, loading, error, diffs }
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
    this._stopEditorLiveListener();
    this._clearTriggeredEntities();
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

  _toast(message, kind = "info", opts = {}) {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const undoable = Boolean(opts.undoable && this._undo.size > 0);
    this._toasts.push({ id, message, kind, undoable });
    this._renderToasts();
    const duration = typeof opts.duration === "number" ? opts.duration : undoable ? 5500 : 3200;
    setTimeout(() => {
      this._toasts = this._toasts.filter((t) => t.id !== id);
      this._renderToasts();
    }, duration);
  }

  _renderToasts() {
    const wrap = this.shadowRoot?.querySelector(".qo-toast-wrap");
    if (!wrap) return;
    wrap.innerHTML = this._toasts
      .map(
        (t) =>
          `<div class="qo-toast ${escapeHtml(t.kind)}">
            <span>${escapeHtml(t.message)}</span>
            ${
              t.undoable
                ? `<button type="button" class="qo-toast-action" data-action="undo-last">${escapeHtml(this._t.undoBtn)}</button>`
                : ""
            }
          </div>`
      )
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
      const [floors, areas, labels, devices, entities, configEntriesRes, exposeRes] =
        await Promise.allSettled([
          ws({ type: "config/floor_registry/list" }),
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

      this._floors = floors.status === "fulfilled" && Array.isArray(floors.value) ? floors.value : [];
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

      // Drop stale selection or walk room if deleted
      const devIdSet = new Set(this._devices.map((d) => d.id));
      for (const sid of Array.from(this._selectedIds)) {
        if (!devIdSet.has(sid)) this._selectedIds.delete(sid);
      }
      if (this._walkAreaId && !this._getAreaById(this._walkAreaId)) {
        this._walkAreaId = "";
      }

      this._recomputeAudit();
    } catch (err) {
      this._loadError = err?.message || String(err);
    } finally {
      this._loading = false;
      this._render();
    }
  }

  _recomputeAudit() {
    this._auditResult = runSmartAudit({
      devices: this._getScopedDevices(),
      entities: this._entities,
      areas: this._areas,
      states: this._hass?.states || {},
      exposedMap: this._exposedMap,
      exposeApiSupported: this._exposeApiSupported,
    });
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

  _isIdentify(entity) {
    return isIdentifyEntity(entity, this._hass?.states);
  }

  _isPrimary(entity) {
    return isPrimaryControllable(entity, this._hass?.states);
  }

  _isDeviceNeedsSetup(device) {
    const displayName = (device.name_by_user || device.name || "").trim();
    if (!device.area_id || isGenericDeviceName(displayName)) return true;
    const rawEnts = this._getDeviceEntities(device.id);
    if (isHubBridgeDevice(device, this._devices, rawEnts, this._hass?.states)) {
      return false;
    }
    const ents = rawEnts.filter(
      (e) => !e.disabled_by && !e.hidden_by && !this._isIdentify(e)
    );
    const hasDevLabel = Array.isArray(device.labels) && device.labels.length > 0;
    const hasEntLabel = ents.some((e) => Array.isArray(e.labels) && e.labels.length > 0);
    return ents.length > 0 && !hasDevLabel && !hasEntLabel;
  }

  _getAreaById(areaId) {
    return this._areas.find((a) => a.area_id === areaId) || null;
  }

  _getFloorById(floorId) {
    return this._floors.find((f) => f.floor_id === floorId) || null;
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
        if (this._hubFilter && d.via_device_id !== this._hubFilter && d.id !== this._hubFilter) {
          return false;
        }
        const modelVal = (d.model || "").trim() || "__UNKNOWN__";
        if (this._modelFilter && modelVal !== this._modelFilter) return false;
        if (q) {
          const area = this._getAreaById(d.area_id);
          const floor = area?.floor_id ? this._getFloorById(area.floor_id) : null;
          const ents = this._getDeviceEntities(d.id);
          const hubDev = d.via_device_id ? this._devices.find((x) => x.id === d.via_device_id) : null;
          const hay = [
            d.name,
            d.name_by_user,
            d.model,
            d.manufacturer,
            area?.name,
            floor?.name,
            hubDev?.name_by_user || hubDev?.name,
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
        const nameA = (a.name_by_user || a.name || "").toLowerCase();
        const nameB = (b.name_by_user || b.name || "").toLowerCase();
        if (this._sortBy === "name") {
          return nameA.localeCompare(nameB);
        }
        if (this._sortBy === "unassigned") {
          const aUn = !a.area_id ? 0 : 1;
          const bUn = !b.area_id ? 0 : 1;
          if (aUn !== bUn) return aUn - bUn;
          const aGen = isGenericDeviceName(a.name_by_user || a.name) ? 0 : 1;
          const bGen = isGenericDeviceName(b.name_by_user || b.name) ? 0 : 1;
          if (aGen !== bGen) return aGen - bGen;
        }
        const aNeeds = this._isDeviceNeedsSetup(a) ? 0 : 1;
        const bNeeds = this._isDeviceNeedsSetup(b) ? 0 : 1;
        if (aNeeds !== bNeeds) return aNeeds - bNeeds;
        return nameA.localeCompare(nameB);
      });
  }

  _getDeviceQuickCaps(deviceId) {
    const device = this._devices.find((d) => d.id === deviceId) || null;
    const states = this._hass?.states || {};
    const ents = this._getDeviceEntities(deviceId).filter((e) => !e.disabled_by);
    const isWallSwitch = isWallSwitchOrPanelDevice(device, ents, states);
    const allLights = ents.filter((e) => getDomain(e.entity_id) === "light");
    const lights = isWallSwitch
      ? allLights.filter((e) => !isRelayLikeEntity(e, device, ents, states))
      : allLights;
    const relays = ents.filter(
      (e) => !e.hidden_by && isRelayLikeEntity(e, device, ents, states)
    );
    return {
      isWallSwitch,
      lights,
      allLights,
      relays,
      covers: ents.filter((e) => getDomain(e.entity_id) === "cover"),
      identifies: ents.filter((e) => this._isIdentify(e)),
      switches: ents.filter((e) => getDomain(e.entity_id) === "switch" && !e.hidden_by),
      events: ents.filter(
        (e) =>
          !e.hidden_by &&
          (getDomain(e.entity_id) === "event" ||
            (getDomain(e.entity_id) === "sensor" && /_action$/i.test(e.entity_id)))
      ),
      ents,
    };
  }

  _getDeviceLiveBadges(ents) {
    const badges = [];
    const states = this._hass?.states || {};
    const lang = this._lang === "en" ? "en" : "zh";
    const primaries = ents.filter((e) => this._isPrimary(e));

    const knownStates = primaries.map((e) => states[e.entity_id]?.state).filter(Boolean);
    if (knownStates.length > 0 && knownStates.every((s) => s === "unavailable")) {
      badges.push({ text: this._t.offlineBadge, cls: "offline", iconName: "wifiOff" });
      return badges;
    }

    // Multi-gang wall switches: show compact per-gang ON/OFF status badges
    const visibleSwitches = primaries.filter((e) => getDomain(e.entity_id) === "switch" && !e.hidden_by);
    const hasLightOrCover = primaries.some((e) => ["light", "cover"].includes(getDomain(e.entity_id)));
    if (!hasLightOrCover && visibleSwitches.length >= 2) {
      visibleSwitches.slice(0, 4).forEach((sw, idx) => {
        const st = states[sw.entity_id];
        if (!st) return;
        const info = formatEntityState({
          domain: "switch",
          state: st.state,
          attributes: st.attributes,
          lang,
          compact: true,
        });
        if (info.text) {
          badges.push({
            text: `${idx + 1} ${info.text}`,
            cls: info.tone,
            iconName: info.iconName,
            entityId: sw.entity_id,
            gangPrefix: String(idx + 1),
          });
        }
      });
    } else {
      // Primary state pill (shows clear ON/OFF + icon for lights, switches, covers, climate, water heaters, humidifiers, fans, locks)
      const mainEnt = primaries.find((e) =>
        ["light", "switch", "cover", "climate", "water_heater", "humidifier", "fan", "lock"].includes(getDomain(e.entity_id))
      );
      if (mainEnt && states[mainEnt.entity_id]) {
        const st = states[mainEnt.entity_id];
        const dom = getDomain(mainEnt.entity_id);
        const info = formatEntityState({
          domain: dom,
          state: st.state,
          attributes: st.attributes,
          lang,
          compact: true,
        });
        if (info.text) {
          badges.push({
            text: info.text,
            cls: info.tone,
            iconName: info.iconName,
            entityId: mainEnt.entity_id,
          });
        }
      }
    }

    // Low battery warning badge
    for (const e of ents) {
      if (getDomain(e.entity_id) !== "sensor") continue;
      const st = states[e.entity_id];
      if (!st) continue;
      const isBat =
        st.attributes?.device_class === "battery" ||
        (/battery|电量/i.test(`${e.entity_id} ${e.original_name || ""}`) &&
          st.attributes?.unit_of_measurement === "%");
      if (!isBat) continue;
      const num = Number(st.state);
      if (Number.isFinite(num) && num >= 0 && num < 20) {
        badges.push({
          text: this._t.lowBatBadge(Math.round(num)),
          cls: "lowbat",
          iconName: "batteryLow",
        });
        break;
      }
    }

    return badges;
  }

  _formatEntitySummary(ents) {
    const langKey = this._lang === "en" ? "en" : "zh";
    const names = DOMAIN_NAMES[langKey];
    const counts = new Map();
    for (const e of ents) {
      if (e.hidden_by || this._isIdentify(e)) continue;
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
      if (existing.timerId) clearTimeout(existing.timerId);
      this._activeTests.delete(entityId);
      this._heldLightIds.delete(entityId);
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

  async _holdLightOn(entityId) {
    if (!this._hass || !entityId) return;
    if (this._activeTests.has(entityId)) {
      const existing = this._activeTests.get(entityId);
      if (existing.timerId) clearTimeout(existing.timerId);
      this._activeTests.delete(entityId);
      this._heldLightIds.delete(entityId);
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
      const onPayload = { entity_id: entityId };
      if (supportsBrightness) onPayload.brightness_pct = 100;
      await this._hass.callService("light", "turn_on", onPayload);
      this._activeTests.set(entityId, { timerId: null, restoreFn });
      this._heldLightIds.add(entityId);
      this._toast(this._t.lightHeldToast, "info");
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
      const regEnt = this._entities.find((e) => e.entity_id === entityId);
      const caps = regEnt?.device_id ? this._getDeviceQuickCaps(regEnt.device_id) : null;
      const isSwitchOrRemote =
        caps &&
        caps.lights.length === 0 &&
        caps.covers.length === 0 &&
        (caps.switches.length > 0 || caps.events.length > 0);
      if (isSwitchOrRemote) {
        this._toast(this._t.identifySentSwitch, "info", { duration: 5800 });
      } else {
        this._toast(this._t.identifySent, "success");
      }
    } catch (err) {
      this._toast(`${err?.message || err}`, "error");
    }
  }

  _promptTestSwitch(entityId, labelName) {
    if (!entityId) return;
    // Allow immediate early restore if already testing this switch
    if (this._activeTests.has(entityId)) {
      this._executeTestSwitch(entityId);
      return;
    }
    if (this._switchTestConfirmedSession) {
      this._executeTestSwitch(entityId);
      return;
    }
    const seconds = this._flashSeconds;
    this._confirmDialog = {
      title: this._t.confirmSwitchTitle,
      body: this._t.confirmSwitchBody(labelName || entityId, entityId, seconds),
      okLabel: this._t.confirmSwitchOk(seconds),
      danger: true,
      skipCheckboxLabel: this._t.confirmSwitchSkipSession,
      skipChecked: false,
      onConfirm: (skipSession) => {
        if (skipSession) this._switchTestConfirmedSession = true;
        return this._executeTestSwitch(entityId);
      },
    };
    this._render();
  }

  async _executeTestSwitch(entityId) {
    if (!this._hass || !entityId) return;
    if (this._activeTests.has(entityId)) {
      const existing = this._activeTests.get(entityId);
      if (existing.timerId) clearTimeout(existing.timerId);
      this._activeTests.delete(entityId);
      this._heldLightIds.delete(entityId);
      await existing.restoreFn();
      this._toast(this._t.lightRestored, "info");
      this._render();
      return;
    }

    const svcDomain = getDomain(entityId) === "light" ? "light" : "switch";
    const seconds = this._flashSeconds;
    const wasOn = this._hass.states?.[entityId]?.state === "on";
    const restoreFn = async () => {
      try {
        await this._hass.callService(svcDomain, wasOn ? "turn_on" : "turn_off", {
          entity_id: entityId,
        });
      } catch (_err) {}
    };

    try {
      await this._hass.callService(svcDomain, wasOn ? "turn_off" : "turn_on", {
        entity_id: entityId,
      });
      const timerId = setTimeout(async () => {
        this._activeTests.delete(entityId);
        await restoreFn();
        this._render();
      }, seconds * 1000);
      this._activeTests.set(entityId, { timerId, restoreFn });
      this._toast(this._t.switchTested(seconds), "warn");
      this._render();
    } catch (err) {
      this._toast(`${err?.message || err}`, "error");
    }
  }

  async _restoreAllActiveTests(silent = false) {
    const entries = Array.from(this._activeTests.entries());
    this._activeTests.clear();
    this._heldLightIds.clear();
    for (const [, item] of entries) {
      if (item.timerId) clearTimeout(item.timerId);
      await item.restoreFn();
    }
    if (!silent && entries.length > 0) {
      this._toast(this._t.lightRestored, "info");
      this._render();
    }
  }

  async _restoreEditorTests(draft) {
    if (!draft) return;
    for (const ent of draft.entities || []) {
      if (this._activeTests.has(ent.origEntityId)) {
        const item = this._activeTests.get(ent.origEntityId);
        if (item.timerId) clearTimeout(item.timerId);
        this._activeTests.delete(ent.origEntityId);
        this._heldLightIds.delete(ent.origEntityId);
        await item.restoreFn();
      }
    }
  }

  async _skipAndFlashNext() {
    if (!this._editor || this._saving) return;
    const curId = this._editor.deviceId;
    await this._restoreEditorTests(this._editor);
    const list = this._getFilteredDevices();
    const curIdx = list.findIndex((d) => d.id === curId);
    const ordered = curIdx >= 0 ? [...list.slice(curIdx + 1), ...list.slice(0, curIdx)] : list;
    const nextLight = ordered.find(
      (d) => d.id !== curId && this._isDeviceNeedsSetup(d) && this._getDeviceQuickCaps(d.id).lights.length > 0
    );
    if (nextLight) {
      await this._openEditor(nextLight.id, true);
    } else {
      this._toast(this._t.noNextLight, "info");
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
      this._toast(`${this._t.liveCatchError}: ${err?.message || err}`, "error");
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

  async _startEditorLiveListener() {
    if (this._editorUnsub || !this._hass?.connection?.subscribeEvents) return;
    try {
      this._editorUnsub = await this._hass.connection.subscribeEvents(
        (ev) => this._handleStateChanged(ev, true),
        "state_changed"
      );
    } catch (_err) {}
  }

  async _stopEditorLiveListener() {
    const unsub = this._editorUnsub;
    this._editorUnsub = null;
    if (typeof unsub === "function") {
      try {
        await unsub();
      } catch (_err) {}
    }
  }

  _clearTriggeredEntities() {
    for (const item of this._triggeredEntities.values()) {
      clearTimeout(item.timerId);
    }
    this._triggeredEntities.clear();
  }

  _markEntityTriggered(entityId, detail) {
    const existing = this._triggeredEntities.get(entityId);
    if (existing) clearTimeout(existing.timerId);

    const timerId = setTimeout(() => {
      this._triggeredEntities.delete(entityId);
      this._patchTriggeredEntityCard(entityId);
    }, 8000);

    this._triggeredEntities.set(entityId, { detail, timerId });
    this._patchTriggeredEntityCard(entityId);
  }

  _patchTriggeredEntityCard(entityId) {
    if (!this.shadowRoot) return;
    const card = Array.from(this.shadowRoot.querySelectorAll("[data-entity-card]")).find(
      (el) => el.dataset.entityCard === entityId
    );
    if (!card) return;
    const info = this._triggeredEntities.get(entityId);
    card.classList.toggle("is-triggered", Boolean(info));
    const slot = card.querySelector(".qo-trigger-slot");
    if (slot) {
      slot.innerHTML = info
        ? `<span class="qo-trigger-badge">${icon("sparkles", "qo-ic qo-ic-sm")}<span>${escapeHtml(
            this._t.justTriggered(info.detail)
          )}</span></span>`
        : "";
    }
  }

  _handleStateChanged(ev, fromEditorOnly = false) {
    if (!fromEditorOnly && !this._liveEnabled) return;
    if (fromEditorOnly && !this._editor) return;
    const entityId = ev?.data?.entity_id;
    const newState = ev?.data?.new_state;
    const oldState = ev?.data?.old_state;
    if (!entityId || !newState) return;

    const domain = getDomain(entityId);
    const isActionSensor = domain === "sensor" && /_action$/i.test(entityId);
    const allowed = new Set(["event", "binary_sensor", "switch", "light", "cover", "button", "lock"]);
    if (!allowed.has(domain) && !isActionSensor) return;
    if (domain !== "event" && !isActionSensor && oldState && oldState.state === newState.state) return;
    if (!newState.state || newState.state === "unavailable" || newState.state === "unknown") return;

    const lang = this._lang === "en" ? "en" : "zh";
    let detail;
    if (domain === "event") {
      detail = formatEventType(newState.attributes?.event_type, lang) || newState.state;
    } else if (isActionSensor) {
      detail = formatEventType(newState.state, lang) || newState.state;
    } else {
      const oldText = oldState
        ? formatEntityState({ domain, state: oldState.state, attributes: oldState.attributes, lang, compact: true }).text
        : "?";
      const newText = formatEntityState({
        domain,
        state: newState.state,
        attributes: newState.attributes,
        lang,
        compact: true,
      }).text;
      detail = `${oldText} → ${newText}`;
    }

    // Highlight matching entity row inside the currently open Editor without stealing focus
    if (this._editor && this._editor.entities.some((e) => e.origEntityId === entityId)) {
      this._markEntityTriggered(entityId, detail);
    }

    if (fromEditorOnly) return;

    const regEntity = this._entities.find((e) => e.entity_id === entityId);
    if (!regEntity?.device_id) return;
    const device = this._devices.find((d) => d.id === regEntity.device_id);
    if (!device || (this._hideVirtual && this._isVirtualDevice(device))) return;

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

  // -------------------- Device Editor (Layered + Smart Pre-fill) --------------------

  async _openEditor(deviceId, autoFlash = false) {
    const device = this._devices.find((d) => d.id === deviceId);
    if (!device) return;

    const rawEntities = this._getDeviceEntities(device.id);
    const wasOrganized = !this._isDeviceNeedsSetup(device);

    const aliasMap = new Map();
    const aliasLoadedSet = new Set();
    const detailMap = new Map();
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
          detailMap.set(eid, res.value);
        }
      });
    }

    const enrichedEntities = rawEntities.map((e) => {
      const d = detailMap.get(e.entity_id);
      if (!d) return e;
      return {
        ...e,
        device_class: d.device_class ?? e.device_class,
        original_device_class: d.original_device_class ?? e.original_device_class,
        entity_category: d.entity_category ?? e.entity_category,
        translation_key: d.translation_key ?? e.translation_key,
      };
    });

    const primaryEntities = enrichedEntities.filter((e) => this._isPrimary(e));
    const isSinglePrimary = primaryEntities.length === 1;
    const hasIdentify = enrichedEntities.some((e) => !e.disabled_by && this._isIdentify(e));

    // Build clean baseline entity drafts
    const buildEntityDrafts = () =>
      enrichedEntities.map((e) => {
        const isIdBtn = this._isIdentify(e);
        const origAliases = aliasLoadedSet.has(e.entity_id)
          ? aliasMap.get(e.entity_id)
          : Array.isArray(e.aliases)
          ? e.aliases
          : [];
        const isExposed = Boolean(this._exposedMap?.[e.entity_id]?.conversation);
        let initialName = e.name ?? "";
        if (isSinglePrimary && this._isPrimary(e) && !e.name) initialName = "";

        return {
          origEntityId: e.entity_id,
          newEntityId: e.entity_id,
          origName: e.name ?? null,
          hasEntityName: Boolean(e.has_entity_name),
          originalName: e.original_name || "",
          entityCategory: e.entity_category ?? null,
          deviceClass: e.device_class || e.original_device_class || null,
          name: initialName,
          origAliases: [...origAliases],
          aliasesText: origAliases.join(", "),
          aliasesLoaded: aliasLoadedSet.has(e.entity_id) || Array.isArray(e.aliases),
          aliasesTouched: false,
          origLabels: [...(e.labels || [])],
          labels: new Set(e.labels || []),
          hidden: Boolean(e.hidden_by),
          origHidden: Boolean(e.hidden_by),
          disabled: Boolean(e.disabled_by),
          isIdentify: isIdBtn,
          assistExpose: isExposed,
          origAssistExpose: isExposed,
        };
      });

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
      // Compact mode by default for unorganized single-primary devices!
      advancedOpen: wasOrganized || !isSinglePrimary,
      smartPrefilled: false,
      smartReasons: [],
      entities: buildEntityDrafts(),
    };

    // Save raw baseline snapshot for instant Revert
    draft.rawBaseline = {
      areaId: draft.areaId,
      nameByUser: draft.nameByUser,
      deviceLabels: Array.from(draft.deviceLabels),
      entities: draft.entities.map((e) => ({
        origEntityId: e.origEntityId,
        name: e.name,
        aliasesText: e.aliasesText,
        labels: Array.from(e.labels),
        assistExpose: e.assistExpose,
        hidden: e.hidden,
      })),
    };

    // Silent Zero-Token Local Smart Pre-fill for unorganized devices
    if (!wasOrganized) {
      const suggestion = buildLocalSuggestion({
        device,
        entities: enrichedEntities,
        areas: this._areas,
        labels: this._labels,
        allDevices: this._devices,
        states: this._hass?.states || {},
        walkAreaId: this._walkAreaId && this._walkAreaId !== "__PICK__" ? this._walkAreaId : "",
        patternMemory: this._patternMemory,
        lang: this._lang || "zh",
      });

      if (suggestion.applied) {
        draft.smartPrefilled = true;
        draft.smartReasons = suggestion.reasons;
        if (suggestion.areaId) draft.areaId = suggestion.areaId;
        if (suggestion.deviceName) draft.nameByUser = suggestion.deviceName;
        for (const lid of suggestion.deviceLabels) draft.deviceLabels.add(lid);

        const primaryDraft = pickPrimaryEntity(draft.entities, this._hass?.states);
        if (primaryDraft && draft.isSinglePrimary) {
          for (const lid of suggestion.primaryEntityLabels) primaryDraft.labels.add(lid);
          if (!primaryDraft.aliasesText && suggestion.aliases.length > 0) {
            primaryDraft.aliasesText = suggestion.aliases.join(", ");
            primaryDraft.aliasesTouched = true;
          }
        }
        for (const ent of draft.entities) {
          if (ent.origEntityId in suggestion.assistMap) {
            ent.assistExpose = suggestion.assistMap[ent.origEntityId];
          }
        }
      }
    }

    this._editor = draft;
    this._editorEntityFilter = "all";
    this._editorEntitySearch = "";
    this._showIdentifyEntities = false;
    this._showDisabledEntities = false;
    this._clearTriggeredEntities();
    if (!this._liveEnabled) {
      this._startEditorLiveListener();
    }
    if (draft.strategy === "smart" && !draft.entityIdLocked) {
      this._recomputeSmartEntityIds(draft);
    }
    this._render();

    if (autoFlash) {
      const caps = this._getDeviceQuickCaps(device.id);
      if (caps.lights[0]) this._flashLight(caps.lights[0].entity_id);
    }
  }

  _revertSmartPrefill() {
    if (!this._editor?.rawBaseline) return;
    const base = this._editor.rawBaseline;
    this._editor.areaId = base.areaId;
    this._editor.nameByUser = base.nameByUser;
    this._editor.deviceLabels = new Set(base.deviceLabels);
    this._editor.smartPrefilled = false;
    this._editor.smartReasons = [];
    for (const bEnt of base.entities) {
      const target = this._editor.entities.find((e) => e.origEntityId === bEnt.origEntityId);
      if (target) {
        target.name = bEnt.name;
        target.aliasesText = bEnt.aliasesText;
        target.aliasesTouched = false;
        target.labels = new Set(bEnt.labels);
        target.assistExpose = bEnt.assistExpose;
        target.hidden = bEnt.hidden;
      }
    }
    this._recomputeSmartEntityIds(this._editor);
    this._toast(this._t.smartRestoredToast, "info");
    this._render();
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
        entity: {
          entity_id: entDraft.origEntityId,
          original_name: entDraft.originalName,
          device_class: entDraft.deviceClass,
          entity_category: entDraft.entityCategory,
        },
        areaName,
        deviceName: draft.nameByUser,
        suffixName: entDraft.name,
        isSinglePrimary: draft.isSinglePrimary && !entDraft.isIdentify,
        takenIds,
        states: this._hass?.states || null,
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

  _guardAllRelays() {
    if (!this._editor) return;
    const draft = this._editor;
    const dev = draft.originalDevice;
    const states = this._hass?.states || {};
    let count = 0;

    for (const ent of draft.entities) {
      if (ent.disabled || ent.isIdentify) continue;
      if (!isRelayLikeEntity(ent, dev, draft.entities, states)) continue;
      ent.hidden = true;
      ent.assistExpose = false;
      for (const lbl of this._labels) {
        const text = `${lbl.label_id} ${lbl.name}`;
        if (ALWAYS_ON_LABEL_RE.test(text)) ent.labels.add(lbl.label_id);
        else if (AUTO_OFF_LABEL_RE.test(text)) ent.labels.delete(lbl.label_id);
      }
      count += 1;
    }

    // Also strip any dangerous auto-off labels from device-level labels
    for (const lbl of this._labels) {
      if (AUTO_OFF_LABEL_RE.test(`${lbl.label_id} ${lbl.name}`)) {
        draft.deviceLabels.delete(lbl.label_id);
      }
    }

    if (count > 0) {
      this._toast(this._t.guardAllRelaysApplied(count), "success");
      this._render();
    }
  }

  _isNonCoreSecondaryEntity(ent) {
    if (!ent || ent.disabled || ent.isIdentify || ent.hidden) return false;
    const dom = getDomain(ent.origEntityId);
    if (CORE_CONTROLLABLE_DOMAINS.includes(dom) || dom === "event" || dom === "camera") return false;
    if (dom === "binary_sensor") {
      const dc = String(
        ent.deviceClass || this._hass?.states?.[ent.origEntityId]?.attributes?.device_class || ""
      ).toLowerCase();
      if (["door", "window", "opening", "motion", "occupancy", "presence", "moisture", "smoke", "gas", "safety", "problem"].includes(dc)) {
        return false;
      }
      return ent.entityCategory === "diagnostic" || ent.entityCategory === "config";
    }
    if (dom === "sensor") {
      const st = this._hass?.states?.[ent.origEntityId];
      const dc = String(ent.deviceClass || st?.attributes?.device_class || "").toLowerCase();
      if (["temperature", "humidity", "battery", "illuminance", "power", "energy", "gas", "pm25", "co2"].includes(dc)) {
        return false;
      }
      return true;
    }
    return ["select", "number", "text", "update", "button"].includes(dom);
  }

  _hideNonCoreEntities() {
    if (!this._editor) return;
    let count = 0;
    for (const ent of this._editor.entities) {
      if (this._isNonCoreSecondaryEntity(ent)) {
        ent.hidden = true;
        ent.assistExpose = false;
        count += 1;
      }
    }
    if (count > 0) {
      this._toast(this._t.hideNonCoreApplied(count), "success");
      this._render();
    }
  }

  _applyQuickKeyName(entityIdx, keyLabel) {
    if (!this._editor) return;
    const ent = this._editor.entities[entityIdx];
    if (!ent) return;
    ent.name = keyLabel;
    if (this._editor.strategy === "smart" && !this._editor.entityIdLocked) {
      this._recomputeSmartEntityIds(this._editor);
    }
    this._render();
  }

  _applyAreaPrefixFix(oldAreaName, newAreaName) {
    if (!this._editor) return;
    const nextName = replaceAreaPrefix(this._editor.nameByUser, oldAreaName, newAreaName);
    if (nextName !== this._editor.nameByUser) {
      this._editor.nameByUser = nextName;
      if (this._editor.strategy === "smart" && !this._editor.entityIdLocked) {
        this._recomputeSmartEntityIds(this._editor);
      }
      this._toast(this._t.areaPrefixFixedToast, "success");
      this._render();
    }
  }

  _promptDisableDevice(deviceId) {
    const dev = this._devices.find((d) => d.id === deviceId);
    if (!dev || !this._hass) return;
    const name = dev.name_by_user || dev.name || dev.id;
    this._confirmDialog = {
      title: this._t.confirmDisableDeviceTitle,
      body: this._t.confirmDisableDeviceBody(name),
      okLabel: this._t.disableDeviceOk,
      danger: true,
      onConfirm: async () => {
        try {
          if (this._editor?.deviceId === dev.id) {
            await this._restoreEditorTests(this._editor);
          }
          const undoTx = {
            label: `${this._t.disableDeviceBtn}: ${name}`,
            devices: [
              {
                device_id: dev.id,
                name_by_user: dev.name_by_user ?? null,
                area_id: dev.area_id ?? null,
                labels: [...(dev.labels || [])],
                disabled_by: dev.disabled_by ?? null,
              },
            ],
            entities: [],
            exposes: [],
          };
          await this._hass.callWS({
            type: "config/device_registry/update",
            device_id: dev.id,
            area_id: null,
            disabled_by: "user",
          });
          this._undo.push(undoTx);
          if (this._editor?.deviceId === dev.id) {
            this._editor = null;
            this._stopEditorLiveListener();
            this._clearTriggeredEntities();
          }
          await this._loadAll();
          this._toast(this._t.deviceDisabledToast, "info", { undoable: true });
        } catch (err) {
          this._toast(`${this._t.saveErrorToast}: ${err?.message || err}`, "error");
        }
      },
    };
    this._render();
  }

  async _saveEditor(mode = "close") {
    if (!this._editor || !this._hass || this._saving) return;
    const draft = this._editor;
    const dev = draft.originalDevice;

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

    const undoSnapshot = {
      label: draft.nameByUser.trim() || dev.name_by_user || dev.name || dev.id,
      devices: [
        {
          device_id: dev.id,
          name_by_user: dev.name_by_user ?? null,
          area_id: dev.area_id ?? null,
          labels: [...(dev.labels || [])],
        },
      ],
      entities: [],
      exposes: [],
    };

    try {
      await this._restoreEditorTests(draft);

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

        undoSnapshot.entities.push({
          current_entity_id: finalEntityId,
          restore_entity_id: ent.origEntityId,
          name: ent.origName,
          aliases: ent.origAliases,
          labels: ent.origLabels,
          hidden_by: ent.origHidden ? "user" : null,
        });

        const desiredExpose = targetHidden ? false : ent.assistExpose;
        if (this._exposeApiSupported && desiredExpose !== ent.origAssistExpose) {
          try {
            await this._hass.callWS({
              type: "homeassistant/expose_entity",
              assistants: ["conversation"],
              entity_ids: [finalEntityId],
              should_expose: desiredExpose,
            });
            undoSnapshot.exposes.push({
              entity_id: ent.origEntityId,
              should_expose: ent.origAssistExpose,
            });
          } catch (_err) {}
        }
      }

      // Record pattern memory for future devices of the same model!
      const primaryDraft = pickPrimaryEntity(draft.entities, this._hass?.states);
      this._patternMemory.record({
        device: dev,
        areaName: this._getAreaById(draft.areaId)?.name || "",
        deviceName: trimmedDevName,
        deviceLabels: draft.deviceLabels,
        primaryEntityLabels: primaryDraft?.labels || [],
        primaryAssistExpose: primaryDraft ? primaryDraft.assistExpose : null,
      });

      this._undo.push(undoSnapshot);
      this._editor = null;
      this._stopEditorLiveListener();
      this._clearTriggeredEntities();
      this._saving = false;
      await this._loadAll();
      this._toast(this._t.savedToast, "success", { undoable: true });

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

  // -------------------- Session Undo --------------------

  async _performUndo() {
    if (!this._hass || this._undo.size === 0) return;
    try {
      const res = await this._undo.undoLast(this._hass, this._exposeApiSupported);
      if (res.undone) {
        await this._loadAll();
        this._toast(this._t.undoSuccess(res.label), "info");
      }
    } catch (err) {
      this._toast(`${this._t.undoFail}: ${err?.message || err}`, "error");
    }
  }

  // -------------------- Batch Operations --------------------

  _toggleSelectDevice(deviceId) {
    if (this._selectedIds.has(deviceId)) this._selectedIds.delete(deviceId);
    else this._selectedIds.add(deviceId);
    if (this._selectedIds.size > 0) this._selectMode = true;
    this._render();
  }

  async _executeBatchArea(areaId) {
    const ids = Array.from(this._selectedIds);
    if (!this._hass || ids.length === 0) return;
    const undoTx = { label: `${this._t.batchAreaBtn} (${ids.length})`, devices: [], entities: [], exposes: [] };

    try {
      for (const did of ids) {
        const d = this._devices.find((x) => x.id === did);
        if (!d) continue;
        undoTx.devices.push({
          device_id: d.id,
          name_by_user: d.name_by_user ?? null,
          area_id: d.area_id ?? null,
          labels: [...(d.labels || [])],
        });
        await this._hass.callWS({
          type: "config/device_registry/update",
          device_id: d.id,
          area_id: areaId || null,
        });
      }
      this._undo.push(undoTx);
      this._batchModal = null;
      this._selectedIds.clear();
      this._selectMode = false;
      await this._loadAll();
      this._toast(this._t.batchDoneToast(ids.length), "success", { undoable: true });
    } catch (err) {
      this._toast(`${this._t.saveErrorToast}: ${err?.message || err}`, "error");
    }
  }

  async _executeBatchLabels(mode, labelSet, target = "entity") {
    const ids = Array.from(this._selectedIds);
    const chosen = Array.from(labelSet);
    if (!this._hass || ids.length === 0 || chosen.length === 0) return;
    const undoTx = { label: `${this._t.batchLabelBtn} (${ids.length})`, devices: [], entities: [], exposes: [] };
    let updatedDevices = 0;

    try {
      if (target === "device") {
        for (const did of ids) {
          const d = this._devices.find((x) => x.id === did);
          if (!d) continue;
          undoTx.devices.push({
            device_id: d.id,
            name_by_user: d.name_by_user ?? null,
            area_id: d.area_id ?? null,
            labels: [...(d.labels || [])],
          });
          const next = new Set(d.labels || []);
          for (const lid of chosen) {
            if (mode === "add") next.add(lid);
            else next.delete(lid);
          }
          await this._hass.callWS({
            type: "config/device_registry/update",
            device_id: d.id,
            labels: Array.from(next),
          });
          updatedDevices += 1;
        }
      } else {
        const autoOffChosen = new Set(
          chosen.filter((lid) => {
            const lbl = this._getLabelById(lid);
            return AUTO_OFF_LABEL_RE.test(`${lid} ${lbl?.name || ""}`);
          })
        );

        for (const did of ids) {
          const d = this._devices.find((x) => x.id === did);
          if (!d) continue;
          const devEnts = this._getDeviceEntities(did).filter(
            (e) => !e.disabled_by && !e.hidden_by && !this._isIdentify(e) && this._isPrimary(e)
          );
          const devHasAlwaysOn = (d.labels || []).some((lid) => {
            const lbl = this._getLabelById(lid);
            return ALWAYS_ON_LABEL_RE.test(`${lid} ${lbl?.name || ""}`);
          });

          let devTouched = false;
          for (const e of devEnts) {
            const entHasAlwaysOn =
              devHasAlwaysOn ||
              (e.labels || []).some((lid) => {
                const lbl = this._getLabelById(lid);
                return ALWAYS_ON_LABEL_RE.test(`${lid} ${lbl?.name || ""}`);
              });
            const origLabels = [...(e.labels || [])];
            const next = new Set(origLabels);
            for (const lid of chosen) {
              if (mode === "add") {
                if (entHasAlwaysOn && autoOffChosen.has(lid)) continue;
                next.add(lid);
              } else {
                next.delete(lid);
              }
            }
            const nextArr = Array.from(next);
            const changed =
              nextArr.length !== origLabels.length ||
              nextArr.some((lid) => !origLabels.includes(lid));
            if (!changed) continue;

            undoTx.entities.push({
              current_entity_id: e.entity_id,
              restore_entity_id: e.entity_id,
              labels: origLabels,
            });
            await this._hass.callWS({
              type: "config/entity_registry/update",
              entity_id: e.entity_id,
              labels: nextArr,
            });
            devTouched = true;
          }
          if (devTouched) updatedDevices += 1;
        }
      }

      if (updatedDevices > 0) this._undo.push(undoTx);
      this._batchModal = null;
      this._selectedIds.clear();
      this._selectMode = false;
      await this._loadAll();
      this._toast(this._t.batchDoneToast(updatedDevices), "success", { undoable: updatedDevices > 0 });
    } catch (err) {
      this._toast(`${this._t.saveErrorToast}: ${err?.message || err}`, "error");
    }
  }

  _getBatchRenameDevices() {
    const ordered = [];
    const seen = new Set();
    for (const d of this._getFilteredDevices()) {
      if (this._selectedIds.has(d.id)) {
        ordered.push(d);
        seen.add(d.id);
      }
    }
    for (const did of this._selectedIds) {
      if (seen.has(did)) continue;
      const d = this._devices.find((x) => x.id === did);
      if (d) ordered.push(d);
    }
    return ordered;
  }

  _computeBatchRenamePlan() {
    if (!this._batchModal || this._batchModal.kind !== "rename") return [];
    const devices = this._getBatchRenameDevices();
    const entitiesByDevice = new Map();
    for (const d of devices) {
      entitiesByDevice.set(d.id, this._getDeviceEntities(d.id));
    }
    return buildBatchRenamePlan({
      devices,
      entitiesByDevice,
      areasById: new Map(this._areas.map((a) => [a.area_id, a])),
      template: this._batchModal.template,
      startNum: this._batchModal.startNum,
      allEntities: this._entities,
      states: this._hass?.states || null,
    });
  }

  async _executeBatchRename() {
    if (!this._hass || this._batchModal?.kind !== "rename") return;
    const plan = this._computeBatchRenamePlan();
    if (plan.length === 0) return;

    const updateIds = Boolean(this._batchModal.updateEntityIds);
    const undoTx = {
      label: `${this._t.batchRenameBtn} (${plan.length})`,
      devices: [],
      entities: [],
      exposes: [],
    };

    try {
      let updated = 0;
      for (const item of plan) {
        const dev = this._devices.find((d) => d.id === item.deviceId);
        if (!dev) continue;
        let touched = false;
        if (item.newName && item.newName !== item.oldName) {
          undoTx.devices.push({
            device_id: dev.id,
            name_by_user: dev.name_by_user ?? null,
            area_id: dev.area_id ?? null,
            labels: [...(dev.labels || [])],
          });
          await this._hass.callWS({
            type: "config/device_registry/update",
            device_id: dev.id,
            name_by_user: item.newName,
          });
          touched = true;
        }
        if (updateIds && item.entityRenames.length > 0) {
          for (const ren of item.entityRenames) {
            await this._hass.callWS({
              type: "config/entity_registry/update",
              entity_id: ren.origEntityId,
              new_entity_id: ren.newEntityId,
            });
            undoTx.entities.push({
              current_entity_id: ren.newEntityId,
              restore_entity_id: ren.origEntityId,
            });
            touched = true;
          }
        }
        if (touched) updated += 1;
      }

      if (updated > 0) this._undo.push(undoTx);
      this._batchModal = null;
      this._selectedIds.clear();
      this._selectMode = false;
      await this._loadAll();
      this._toast(this._t.batchDoneToast(updated), "success", { undoable: updated > 0 });
    } catch (err) {
      this._toast(`${this._t.saveErrorToast}: ${err?.message || err}`, "error");
    }
  }

  async _executeBatchAssist(shouldExpose) {
    const ids = Array.from(this._selectedIds);
    if (!this._hass || !this._exposeApiSupported || ids.length === 0) return;
    const undoTx = {
      label: `${shouldExpose ? this._t.batchAssistOnBtn : this._t.batchAssistOffBtn} (${ids.length})`,
      devices: [],
      entities: [],
      exposes: [],
    };
    const targetEids = [];

    for (const did of ids) {
      const ents = this._getDeviceEntities(did).filter(
        (e) => !e.disabled_by && !e.hidden_by && this._isPrimary(e)
      );
      for (const e of ents) {
        const cur = Boolean(this._exposedMap?.[e.entity_id]?.conversation);
        if (cur !== shouldExpose) {
          targetEids.push(e.entity_id);
          undoTx.exposes.push({ entity_id: e.entity_id, should_expose: cur });
        }
      }
    }

    if (targetEids.length === 0) {
      this._toast(this._t.batchDoneToast(0), "info");
      return;
    }

    try {
      await this._hass.callWS({
        type: "homeassistant/expose_entity",
        assistants: ["conversation"],
        entity_ids: targetEids,
        should_expose: shouldExpose,
      });
      this._undo.push(undoTx);
      this._selectedIds.clear();
      this._selectMode = false;
      await this._loadAll();
      this._toast(this._t.batchDoneToast(ids.length), "success", { undoable: true });
    } catch (err) {
      this._toast(`${this._t.saveErrorToast}: ${err?.message || err}`, "error");
    }
  }

  async _executeBatchHideIdentify() {
    const ids = Array.from(this._selectedIds);
    if (!this._hass || ids.length === 0) return;
    const undoTx = { label: this._t.batchHideIdentifyBtn, devices: [], entities: [], exposes: [] };
    let count = 0;

    try {
      for (const did of ids) {
        const idEnts = this._getDeviceEntities(did).filter(
          (e) => !e.disabled_by && this._isIdentify(e) && !e.hidden_by
        );
        for (const e of idEnts) {
          undoTx.entities.push({
            current_entity_id: e.entity_id,
            restore_entity_id: e.entity_id,
            hidden_by: null,
          });
          await this._hass.callWS({
            type: "config/entity_registry/update",
            entity_id: e.entity_id,
            hidden_by: "user",
          });
          if (this._exposeApiSupported && this._exposedMap?.[e.entity_id]?.conversation) {
            undoTx.exposes.push({ entity_id: e.entity_id, should_expose: true });
            await this._hass.callWS({
              type: "homeassistant/expose_entity",
              assistants: ["conversation"],
              entity_ids: [e.entity_id],
              should_expose: false,
            });
          }
          count += 1;
        }
      }
      if (count > 0) this._undo.push(undoTx);
      this._selectedIds.clear();
      this._selectMode = false;
      await this._loadAll();
      this._toast(this._t.batchDoneToast(count), "success", { undoable: count > 0 });
    } catch (err) {
      this._toast(`${this._t.saveErrorToast}: ${err?.message || err}`, "error");
    }
  }

  // -------------------- Smart Health Audit Auto-Fix --------------------

  async _runAuditAutoFix(categoryId) {
    const cat = this._auditResult.categories.find((c) => c.id === categoryId);
    if (!cat || !cat.autoFixable || !this._hass) return;

    const undoTx = { label: this._t.auditFixUndoLabel(cat.items.length), devices: [], entities: [], exposes: [] };
    let fixed = 0;

    try {
      if (categoryId === "unprotected_relay") {
        const cleanedDevices = new Set();
        for (const item of cat.items) {
          if (item.devHasAutoOff && !cleanedDevices.has(item.deviceId)) {
            const dev = this._devices.find((d) => d.id === item.deviceId);
            if (dev) {
              const origDevLabels = [...(dev.labels || [])];
              const nextDevLabels = origDevLabels.filter((lid) => {
                const lbl = this._getLabelById(lid);
                return !AUTO_OFF_LABEL_RE.test(`${lid} ${lbl?.name || ""}`);
              });
              undoTx.devices.push({
                device_id: dev.id,
                name_by_user: dev.name_by_user ?? null,
                area_id: dev.area_id ?? null,
                labels: origDevLabels,
              });
              await this._hass.callWS({
                type: "config/device_registry/update",
                device_id: dev.id,
                labels: nextDevLabels,
              });
            }
            cleanedDevices.add(item.deviceId);
          }

          const orig = this._entities.find((e) => e.entity_id === item.entityId);
          const origEntLabels = [...(orig?.labels || [])];
          const nextEntLabels = origEntLabels.filter((lid) => {
            const lbl = this._getLabelById(lid);
            return !AUTO_OFF_LABEL_RE.test(`${lid} ${lbl?.name || ""}`);
          });
          undoTx.entities.push({
            current_entity_id: item.entityId,
            restore_entity_id: item.entityId,
            labels: origEntLabels,
            hidden_by: orig?.hidden_by ?? null,
          });
          await this._hass.callWS({
            type: "config/entity_registry/update",
            entity_id: item.entityId,
            labels: nextEntLabels,
            hidden_by: "user",
          });
          if (this._exposeApiSupported && this._exposedMap?.[item.entityId]?.conversation) {
            undoTx.exposes.push({ entity_id: item.entityId, should_expose: true });
            await this._hass.callWS({
              type: "homeassistant/expose_entity",
              assistants: ["conversation"],
              entity_ids: [item.entityId],
              should_expose: false,
            });
          }
          fixed += 1;
        }
      } else if (categoryId === "unhidden_identify") {
        for (const item of cat.items) {
          undoTx.entities.push({
            current_entity_id: item.entityId,
            restore_entity_id: item.entityId,
            hidden_by: null,
          });
          await this._hass.callWS({
            type: "config/entity_registry/update",
            entity_id: item.entityId,
            hidden_by: "user",
          });
          if (this._exposeApiSupported && this._exposedMap?.[item.entityId]?.conversation) {
            undoTx.exposes.push({ entity_id: item.entityId, should_expose: true });
            await this._hass.callWS({
              type: "homeassistant/expose_entity",
              assistants: ["conversation"],
              entity_ids: [item.entityId],
              should_expose: false,
            });
          }
          fixed += 1;
        }
      } else if (categoryId === "risky_assist") {
        const eids = cat.items.map((x) => x.entityId);
        for (const eid of eids) {
          undoTx.exposes.push({ entity_id: eid, should_expose: true });
        }
        await this._hass.callWS({
          type: "homeassistant/expose_entity",
          assistants: ["conversation"],
          entity_ids: eids,
          should_expose: false,
        });
        fixed = eids.length;
      } else if (categoryId === "redundant_name") {
        for (const item of cat.items) {
          const orig = this._entities.find((e) => e.entity_id === item.entityId);
          undoTx.entities.push({
            current_entity_id: item.entityId,
            restore_entity_id: item.entityId,
            name: orig?.name ?? null,
          });
          await this._hass.callWS({
            type: "config/entity_registry/update",
            entity_id: item.entityId,
            name: "",
          });
          fixed += 1;
        }
      }

      if (fixed > 0) this._undo.push(undoTx);
      await this._loadAll();
      this._toast(this._t.auditFixedToast(fixed), "success", { undoable: fixed > 0 });
    } catch (err) {
      this._toast(`${this._t.saveErrorToast}: ${err?.message || err}`, "error");
    }
  }

  // -------------------- Pure-Frontend AI Assistant --------------------

  async _openAiModal(mode, deviceIds) {
    if (!this._hass || !deviceIds?.length) return;
    const agents = await fetchConversationAgents(this._hass);
    const saved = getSavedAgentId();
    const defaultAgent =
      agents.find((a) => a.id === saved)?.id ||
      agents.find((a) => !a.isBuiltIn)?.id ||
      agents[0]?.id ||
      "";

    this._aiModal = {
      mode,
      deviceIds,
      agents,
      selectedAgentId: defaultAgent,
      loading: false,
      error: null,
      diffs: [],
      hasRun: false,
    };
    this._render();

    // Auto-run immediately if an external LLM agent is available
    const chosen = agents.find((a) => a.id === defaultAgent);
    if (chosen && !chosen.isBuiltIn) {
      await this._runAiRequest();
    }
  }

  async _runAiRequest() {
    const modal = this._aiModal;
    if (!modal || !this._hass || modal.loading) return;
    modal.loading = true;
    modal.error = null;
    modal.diffs = [];
    this._render();

    try {
      const devicesById = new Map(this._devices.map((d) => [d.id, d]));
      const entitiesByDeviceId = new Map();
      const devicesPayload = [];

      for (const did of modal.deviceIds) {
        const dev = devicesById.get(did);
        if (!dev) continue;
        const ents = this._getDeviceEntities(did).filter((e) => !e.disabled_by && !this._isIdentify(e));
        entitiesByDeviceId.set(did, ents);

        // If running from single editor, reflect current draft area & name!
        const isDraft = modal.mode === "editor" && this._editor?.deviceId === did;
        const areaId = isDraft ? this._editor.areaId : dev.area_id;
        const curName = isDraft ? this._editor.nameByUser : dev.name_by_user || dev.name || dev.id;

        const roomSiblings = areaId
          ? this._devices
              .filter((d) => d.id !== dev.id && d.area_id === areaId && !d.disabled_by)
              .map((d) => (d.name_by_user || d.name || "").trim())
              .filter((n) => n && !isGenericDeviceName(n))
              .slice(0, 8)
          : [];

        devicesPayload.push({
          device_id: dev.id,
          current_name: curName,
          area_name: this._getAreaById(areaId)?.name || "",
          device_role: inferDeviceType(dev, ents, this._hass?.states || {}, this._lang || "zh").noun,
          room_siblings: roomSiblings,
          manufacturer: dev.manufacturer || "",
          model: dev.model || "",
          entities: ents.map((e) => ({
            entity_id: e.entity_id,
            original_name: e.original_name || "",
            state: this._hass.states?.[e.entity_id]?.state || "",
            is_relay: isRelayLikeEntity(e, dev, ents, this._hass?.states || {}),
          })),
        });
      }

      const suggestions = await requestAiSuggestions({
        hass: this._hass,
        agentId: modal.selectedAgentId || undefined,
        devicesPayload,
        areas: this._areas,
        labels: this._labels,
        lang: this._lang || "zh",
      });

      modal.diffs = buildAiDiffPreview({
        suggestions,
        devicesById,
        entitiesByDeviceId,
        exposedMap: this._exposedMap,
        areas: this._areas,
        labels: this._labels,
        states: this._hass?.states || null,
      });
      modal.hasRun = true;
    } catch (err) {
      modal.error = `${this._t.aiErrorPrefix}: ${err?.message || err}`;
    } finally {
      modal.loading = false;
      this._render();
    }
  }

  async _applyAiDiffs() {
    const modal = this._aiModal;
    if (!modal) return;
    const selected = modal.diffs.filter((d) => d.checked);
    if (selected.length === 0) {
      this._aiModal = null;
      this._render();
      return;
    }

    if (modal.mode === "editor" && this._editor) {
      const first = selected[0];
      const sug = first.suggestion;
      if (sug.name) this._editor.nameByUser = sug.name;
      if (sug.area_id) this._editor.areaId = sug.area_id;
      const primary = pickPrimaryEntity(this._editor.entities, this._hass?.states);
      if (Array.isArray(sug.labels) && sug.labels.length > 0) {
        if (primary) {
          for (const lid of sug.labels) primary.labels.add(lid);
        } else {
          for (const lid of sug.labels) this._editor.deviceLabels.add(lid);
        }
      }
      if (Array.isArray(sug.aliases) && sug.aliases.length > 0 && primary) {
        const cur = primary.aliasesText
          .split(/[,，\n]+/)
          .map((s) => s.trim())
          .filter(Boolean);
        primary.aliasesText = Array.from(new Set([...cur, ...sug.aliases])).join(", ");
        primary.aliasesTouched = true;
      }
      if (typeof sug.assist_expose === "boolean" && primary) {
        primary.assistExpose = sug.assist_expose;
      }
      this._recomputeSmartEntityIds(this._editor);
      this._aiModal = null;
      this._toast(this._t.aiAppliedDraftToast, "success");
      this._render();
      return;
    }

    // Batch write to HA with Undo snapshot
    const undoTx = {
      label: `${this._t.batchAiPolishBtn} (${selected.length})`,
      devices: [],
      entities: [],
      exposes: [],
    };

    try {
      for (const item of selected) {
        const dev = this._devices.find((d) => d.id === item.deviceId);
        if (!dev) continue;
        const sug = item.suggestion;
        const devUpdate = { type: "config/device_registry/update", device_id: dev.id };
        let devDirty = false;
        if (sug.name && sug.name !== (dev.name_by_user || dev.name)) {
          devUpdate.name_by_user = sug.name;
          devDirty = true;
        }
        if (sug.area_id && sug.area_id !== dev.area_id) {
          devUpdate.area_id = sug.area_id;
          devDirty = true;
        }
        if (devDirty) {
          undoTx.devices.push({
            device_id: dev.id,
            name_by_user: dev.name_by_user ?? null,
            area_id: dev.area_id ?? null,
            labels: [...(dev.labels || [])],
          });
          await this._hass.callWS(devUpdate);
        }

        const primary = pickPrimaryEntity(this._getDeviceEntities(dev.id), this._hass?.states);
        if (primary) {
          const entUpdate = { type: "config/entity_registry/update", entity_id: primary.entity_id };
          let entDirty = false;
          if (Array.isArray(sug.labels) && sug.labels.length > 0) {
            entUpdate.labels = Array.from(new Set([...(primary.labels || []), ...sug.labels]));
            entDirty = true;
          }
          if (Array.isArray(sug.aliases) && sug.aliases.length > 0) {
            entUpdate.aliases = Array.from(new Set([...(primary.aliases || []), ...sug.aliases]));
            entDirty = true;
          }
          if (entDirty) {
            undoTx.entities.push({
              current_entity_id: primary.entity_id,
              restore_entity_id: primary.entity_id,
              labels: [...(primary.labels || [])],
              aliases: [...(primary.aliases || [])],
            });
            await this._hass.callWS(entUpdate);
          }

          if (this._exposeApiSupported && typeof sug.assist_expose === "boolean") {
            const curExp = Boolean(this._exposedMap?.[primary.entity_id]?.conversation);
            if (curExp !== sug.assist_expose) {
              undoTx.exposes.push({ entity_id: primary.entity_id, should_expose: curExp });
              await this._hass.callWS({
                type: "homeassistant/expose_entity",
                assistants: ["conversation"],
                entity_ids: [primary.entity_id],
                should_expose: sug.assist_expose,
              });
            }
          }
        }
      }

      this._undo.push(undoTx);
      this._aiModal = null;
      this._selectedIds.clear();
      this._selectMode = false;
      await this._loadAll();
      this._toast(this._t.aiAppliedBatchToast(selected.length), "success", { undoable: true });
    } catch (err) {
      this._toast(`${this._t.saveErrorToast}: ${err?.message || err}`, "error");
    }
  }

  // -------------------- In-panel Area & Label Create / Edit / Delete --------------------

  async _submitAreaModal() {
    if (!this._areaModal || !this._hass) return;
    const name = this._areaModal.name.trim();
    if (!name) {
      this._toast(this._t.requiredField, "warn");
      return;
    }
    const aliases = this._areaModal.aliases
      .split(/[,，\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const isEdit = Boolean(this._areaModal.editAreaId);
    const payload = isEdit
      ? {
          type: "config/area_registry/update",
          area_id: this._areaModal.editAreaId,
          name,
          icon: this._areaModal.icon.trim() || null,
          aliases,
          labels: Array.from(this._areaModal.labels),
        }
      : { type: "config/area_registry/create", name };

    if (!isEdit) {
      if (this._areaModal.icon.trim()) payload.icon = this._areaModal.icon.trim();
      if (aliases.length > 0) payload.aliases = aliases;
      if (this._areaModal.labels.size > 0) payload.labels = Array.from(this._areaModal.labels);
    }
    if (this._floors.length > 0) {
      payload.floor_id = this._areaModal.floorId || null;
    }
    if (isEdit) {
      if (this._areaModal.temperatureEntityId !== this._areaModal.origTemperatureEntityId) {
        payload.temperature_entity_id = this._areaModal.temperatureEntityId || null;
      }
      if (this._areaModal.humidityEntityId !== this._areaModal.origHumidityEntityId) {
        payload.humidity_entity_id = this._areaModal.humidityEntityId || null;
      }
    } else {
      if (this._areaModal.temperatureEntityId) {
        payload.temperature_entity_id = this._areaModal.temperatureEntityId;
      }
      if (this._areaModal.humidityEntityId) {
        payload.humidity_entity_id = this._areaModal.humidityEntityId;
      }
    }

    try {
      const saved = await this._hass.callWS(payload);
      if (isEdit) {
        this._areas = this._areas.map((a) => (a.area_id === saved.area_id ? saved : a));
        this._toast(this._t.areaUpdated, "success");
      } else {
        this._areas = [...this._areas, saved];
        if (this._editor && saved?.area_id) {
          this._editor.areaId = saved.area_id;
          this._recomputeSmartEntityIds(this._editor);
        }
        this._toast(this._t.areaCreated, "success");
      }
      this._areaModal = null;
      this._render();
    } catch (err) {
      this._toast(`${err?.message || err}`, "error");
    }
  }

  _promptDeleteArea(areaId) {
    const area = this._getAreaById(areaId);
    if (!area) return;
    const count = this._devices.filter((d) => d.area_id === areaId).length;
    this._confirmDialog = {
      title: this._t.confirmDeleteAreaTitle,
      body: this._t.confirmDeleteAreaBody(area.name, count),
      okLabel: this._t.deleteBtn,
      danger: true,
      onConfirm: async () => {
        try {
          await this._hass.callWS({ type: "config/area_registry/delete", area_id: areaId });
          if (this._walkAreaId === areaId) this._walkAreaId = "";
          await this._loadAll();
          this._toast(this._t.areaDeleted, "info");
        } catch (err) {
          this._toast(`${err?.message || err}`, "error");
        }
      },
    };
    this._render();
  }

  async _submitLabelModal() {
    if (!this._labelModal || !this._hass) return;
    const name = this._labelModal.name.trim();
    if (!name) {
      this._toast(this._t.requiredField, "warn");
      return;
    }

    const isEdit = Boolean(this._labelModal.editLabelId);
    const payload = isEdit
      ? {
          type: "config/label_registry/update",
          label_id: this._labelModal.editLabelId,
          name,
          color: this._labelModal.color || "blue",
          icon: this._labelModal.icon.trim() || null,
          description: this._labelModal.description.trim() || null,
        }
      : {
          type: "config/label_registry/create",
          name,
          color: this._labelModal.color || "blue",
        };

    if (!isEdit) {
      if (this._labelModal.icon.trim()) payload.icon = this._labelModal.icon.trim();
      if (this._labelModal.description.trim()) payload.description = this._labelModal.description.trim();
    }

    try {
      const saved = await this._hass.callWS(payload);
      if (isEdit) {
        this._labels = this._labels.map((l) => (l.label_id === saved.label_id ? saved : l));
        this._toast(this._t.labelUpdated, "success");
      } else {
        this._labels = [...this._labels, saved];
        this._toast(this._t.labelCreated, "success");
      }
      this._labelModal = null;
      this._render();
    } catch (err) {
      this._toast(`${err?.message || err}`, "error");
    }
  }

  _promptDeleteLabel(labelId) {
    const lbl = this._getLabelById(labelId);
    if (!lbl) return;
    const count =
      this._devices.filter((d) => (d.labels || []).includes(labelId)).length +
      this._entities.filter((e) => (e.labels || []).includes(labelId)).length;
    this._confirmDialog = {
      title: this._t.confirmDeleteLabelTitle,
      body: this._t.confirmDeleteLabelBody(lbl.name, count),
      okLabel: this._t.deleteBtn,
      danger: true,
      onConfirm: async () => {
        try {
          await this._hass.callWS({ type: "config/label_registry/delete", label_id: labelId });
          await this._loadAll();
          this._toast(this._t.labelDeleted, "info");
        } catch (err) {
          this._toast(`${err?.message || err}`, "error");
        }
      },
    };
    this._render();
  }

  // -------------------- YAML Export & Import Diff Sync --------------------

  _generateDevicesYaml(scope = "visible") {
    const baseDevices =
      scope === "done"
        ? this._getScopedDevices().filter((d) => !this._isDeviceNeedsSetup(d))
        : this._getFilteredDevices();

    const entitiesByDevice = new Map();
    for (const e of this._entities) {
      if (!e.device_id) continue;
      if (!entitiesByDevice.has(e.device_id)) entitiesByDevice.set(e.device_id, []);
      entitiesByDevice.get(e.device_id).push(e);
    }

    return generateDevicesYaml({
      devices: baseDevices,
      entitiesByDevice,
      areasById: new Map(this._areas.map((a) => [a.area_id, a])),
      floorsById: new Map(this._floors.map((f) => [f.floor_id, f])),
      exposedMap: this._exposedMap,
      exposeApiSupported: this._exposeApiSupported,
      getIntegrationDomain: (d) => this._getDeviceIntegrationDomain(d),
      isDeviceNeedsSetup: (d) => this._isDeviceNeedsSetup(d),
    });
  }

  _parseYamlImport() {
    if (!this._yamlModal) return;
    try {
      const parsed = parseDevicesYaml(this._yamlModal.importText);
      const diffResult = computeYamlDiff({
        parsedDevices: parsed.devices,
        devices: this._devices,
        entities: this._entities,
        areas: this._areas,
        labels: this._labels,
        exposedMap: this._exposedMap,
        exposeApiSupported: this._exposeApiSupported,
      });
      this._yamlModal.parsedDiff = diffResult;
      this._yamlModal.parseError = null;
    } catch (err) {
      this._yamlModal.parsedDiff = null;
      this._yamlModal.parseError = err?.message || String(err);
    }
    this._render();
  }

  async _applyYamlImport() {
    const diffRes = this._yamlModal?.parsedDiff;
    if (!diffRes || !this._hass) return;
    const selected = diffRes.diffs.filter((d) => d.checked);
    if (selected.length === 0) return;

    const undoTx = {
      label: this._t.yamlSyncUndoLabel(selected.length),
      devices: [],
      entities: [],
      exposes: [],
    };

    try {
      let appliedDevices = 0;
      for (const item of selected) {
        const liveDev = this._devices.find((d) => d.id === item.deviceId);
        if (!liveDev) continue;
        let touched = false;

        if (Object.keys(item.devicePatch).length > 0) {
          undoTx.devices.push({
            device_id: liveDev.id,
            name_by_user: liveDev.name_by_user ?? null,
            area_id: liveDev.area_id ?? null,
            labels: [...(liveDev.labels || [])],
          });
          await this._hass.callWS({
            type: "config/device_registry/update",
            device_id: liveDev.id,
            ...item.devicePatch,
          });
          touched = true;
        }

        for (const ep of item.entityPatches) {
          const liveEnt = this._entities.find((e) => e.entity_id === ep.entity_id);
          if (!liveEnt) continue;
          const payload = { type: "config/entity_registry/update", entity_id: ep.entity_id };
          let hasRegUpdate = false;
          let finalId = ep.entity_id;

          if ("name" in ep) {
            payload.name = ep.name;
            hasRegUpdate = true;
          }
          if ("aliases" in ep) {
            payload.aliases = ep.aliases;
            hasRegUpdate = true;
          }
          if ("labels" in ep) {
            payload.labels = ep.labels;
            hasRegUpdate = true;
          }
          if ("hidden_by" in ep) {
            payload.hidden_by = ep.hidden_by;
            hasRegUpdate = true;
          }
          if (ep.new_entity_id && item.allowEntityIdRename) {
            payload.new_entity_id = ep.new_entity_id;
            finalId = ep.new_entity_id;
            hasRegUpdate = true;
          }

          if (hasRegUpdate) {
            undoTx.entities.push({
              current_entity_id: finalId,
              restore_entity_id: liveEnt.entity_id,
              name: liveEnt.name ?? null,
              aliases: [...(liveEnt.aliases || [])],
              labels: [...(liveEnt.labels || [])],
              hidden_by: liveEnt.hidden_by ?? null,
            });
            await this._hass.callWS(payload);
            touched = true;
          }

          if (this._exposeApiSupported && typeof ep.assist_exposed === "boolean") {
            const curExp = Boolean(this._exposedMap?.[liveEnt.entity_id]?.conversation);
            if (curExp !== ep.assist_exposed) {
              undoTx.exposes.push({ entity_id: liveEnt.entity_id, should_expose: curExp });
              await this._hass.callWS({
                type: "homeassistant/expose_entity",
                assistants: ["conversation"],
                entity_ids: [finalId],
                should_expose: ep.assist_exposed,
              });
              touched = true;
            }
          }
        }

        if (touched) appliedDevices += 1;
      }

      if (appliedDevices > 0) this._undo.push(undoTx);
      this._yamlModal = null;
      await this._loadAll();
      this._toast(this._t.importDoneToast(appliedDevices), "success", { undoable: appliedDevices > 0 });
    } catch (err) {
      this._toast(`${this._t.saveErrorToast}: ${err?.message || err}`, "error");
    }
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

  // -------------------- Event Delegation & Keyboard Shortcuts --------------------

  _onKeyDown(ev) {
    const activeTag = this.shadowRoot?.activeElement?.tagName?.toLowerCase() || "";
    const inInput = activeTag === "input" || activeTag === "textarea" || activeTag === "select";

    if (ev.key === "Escape") {
      if (this._confirmDialog) this._confirmDialog = null;
      else if (this._aiModal) this._aiModal = null;
      else if (this._areaModal) this._areaModal = null;
      else if (this._labelModal) this._labelModal = null;
      else if (this._batchModal) this._batchModal = null;
      else if (this._auditModal) this._auditModal = false;
      else if (this._manageModal) this._manageModal = null;
      else if (this._yamlModal) this._yamlModal = null;
      else if (this._editor && !this._saving) {
        const closingDraft = this._editor;
        this._editor = null;
        this._stopEditorLiveListener();
        this._clearTriggeredEntities();
        this._restoreEditorTests(closingDraft);
      }
      else return;
      this._render();
      return;
    }

    if ((ev.metaKey || ev.ctrlKey) && ev.key === "Enter" && this._editor && !this._saving) {
      ev.preventDefault();
      this._saveEditor("next");
      return;
    }

    if (
      (ev.metaKey || ev.ctrlKey) &&
      ev.key.toLowerCase() === "z" &&
      !ev.shiftKey &&
      !inInput &&
      !this._editor &&
      this._undo.size > 0
    ) {
      ev.preventDefault();
      this._performUndo();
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
      case "start-live-catch":
        if (!this._liveEnabled) {
          await this._startLiveCatch();
          this._render();
        }
        this._toast(this._t.catchSwitchStarted, "info", { duration: 4800 });
        if (typeof window !== "undefined" && window.scrollTo) {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        break;
      case "clear-live":
        this._liveEvents = [];
        this._render();
        break;
      case "toggle-walk-mode":
        if (this._walkAreaId) {
          this._walkAreaId = "";
        } else {
          this._walkAreaId = this._areas[0]?.area_id || "__PICK__";
        }
        this._render();
        break;
      case "exit-walk-mode":
        this._walkAreaId = "";
        this._render();
        break;
      case "undo-last":
        await this._performUndo();
        break;
      case "open-audit":
        this._recomputeAudit();
        this._auditModal = true;
        this._render();
        break;
      case "close-audit":
        this._auditModal = false;
        this._render();
        break;
      case "audit-fix":
        await this._runAuditAutoFix(el.dataset.catId);
        break;
      case "audit-open-device":
        this._auditModal = false;
        await this._openEditor(el.dataset.deviceId, false);
        break;
      case "open-manage":
        this._manageModal = { tab: el.dataset.tab || "areas" };
        this._render();
        break;
      case "close-manage":
        this._manageModal = null;
        this._render();
        break;
      case "set-manage-tab":
        if (this._manageModal) {
          this._manageModal.tab = el.dataset.tab;
          this._render();
        }
        break;
      case "toggle-select-mode":
        this._selectMode = !this._selectMode;
        if (!this._selectMode) this._selectedIds.clear();
        this._render();
        break;
      case "toggle-select-device":
        ev.stopPropagation();
        this._toggleSelectDevice(el.dataset.deviceId);
        break;
      case "select-all-visible": {
        const filtered = this._getFilteredDevices();
        const allSelected = filtered.length > 0 && filtered.every((d) => this._selectedIds.has(d.id));
        if (allSelected) {
          for (const d of filtered) this._selectedIds.delete(d.id);
        } else {
          for (const d of filtered) this._selectedIds.add(d.id);
          this._selectMode = true;
        }
        this._render();
        break;
      }
      case "select-group": {
        const ids = (el.dataset.ids || "").split(",").filter(Boolean);
        const allSel = ids.length > 0 && ids.every((id) => this._selectedIds.has(id));
        for (const id of ids) {
          if (allSel) this._selectedIds.delete(id);
          else this._selectedIds.add(id);
        }
        if (this._selectedIds.size > 0) this._selectMode = true;
        this._render();
        break;
      }
      case "clear-selection":
        this._selectedIds.clear();
        this._selectMode = false;
        this._render();
        break;
      case "batch-open-area":
        this._batchModal = { kind: "area", areaId: this._walkAreaId && this._walkAreaId !== "__PICK__" ? this._walkAreaId : "" };
        this._render();
        break;
      case "batch-pick-area":
        if (this._batchModal) {
          this._batchModal.areaId = el.dataset.areaId;
          this._render();
        }
        break;
      case "batch-submit-area":
        await this._executeBatchArea(this._batchModal?.areaId || "");
        break;
      case "batch-open-label":
        this._batchModal = { kind: "label", mode: "add", target: "entity", labels: new Set() };
        this._render();
        break;
      case "batch-set-label-mode":
        if (this._batchModal) {
          this._batchModal.mode = el.dataset.mode;
          this._render();
        }
        break;
      case "batch-set-label-target":
        if (this._batchModal) {
          this._batchModal.target = el.dataset.target;
          this._render();
        }
        break;
      case "batch-toggle-label":
        if (this._batchModal) {
          const lid = el.dataset.labelId;
          if (this._batchModal.labels.has(lid)) this._batchModal.labels.delete(lid);
          else this._batchModal.labels.add(lid);
          this._render();
        }
        break;
      case "batch-submit-label":
        if (this._batchModal) {
          await this._executeBatchLabels(
            this._batchModal.mode,
            this._batchModal.labels,
            this._batchModal.target || "entity"
          );
        }
        break;
      case "batch-open-rename": {
        const selDevs = this._getBatchRenameDevices();
        const areaIds = new Set(selDevs.map((d) => d.area_id).filter(Boolean));
        let defaultAreaName = "";
        if (areaIds.size === 1) {
          defaultAreaName = this._getAreaById(Array.from(areaIds)[0])?.name || "";
        } else if (this._walkAreaId && this._walkAreaId !== "__PICK__") {
          defaultAreaName = this._getAreaById(this._walkAreaId)?.name || "";
        }
        const firstDev = selDevs[0];
        const firstEnts = firstDev ? this._getDeviceEntities(firstDev.id) : [];
        const inferred = firstDev
          ? inferDeviceType(firstDev, firstEnts, this._hass?.states || {}, this._lang || "zh").noun
          : "";
        const defaultTpl =
          defaultAreaName || inferred
            ? `${defaultAreaName}${inferred}${this._lang === "en" ? " {n}" : "{n}"}`
            : "";
        this._batchModal = {
          kind: "rename",
          template: defaultTpl,
          startNum: 1,
          updateEntityIds: true,
        };
        this._render();
        break;
      }
      case "batch-submit-rename":
        await this._executeBatchRename();
        break;
      case "close-batch-modal":
        this._batchModal = null;
        this._render();
        break;
      case "batch-assist-on":
        await this._executeBatchAssist(true);
        break;
      case "batch-assist-off":
        await this._executeBatchAssist(false);
        break;
      case "batch-hide-identify":
        await this._executeBatchHideIdentify();
        break;
      case "batch-ai-polish":
        await this._openAiModal("batch", Array.from(this._selectedIds));
        break;
      case "ai-suggest-single":
        if (this._editor) await this._openAiModal("editor", [this._editor.deviceId]);
        break;
      case "close-ai-modal":
        this._aiModal = null;
        this._render();
        break;
      case "ai-run":
        await this._runAiRequest();
        break;
      case "ai-toggle-diff":
        if (this._aiModal) {
          const d = this._aiModal.diffs[Number(el.dataset.idx)];
          if (d) d.checked = !d.checked;
          this._render();
        }
        break;
      case "ai-apply":
        await this._applyAiDiffs();
        break;
      case "restore-all":
        await this._restoreAllActiveTests();
        break;
      case "set-tab":
        this._tab = el.dataset.tab;
        this._render();
        break;
      case "open-area-modal":
        this._areaModal = {
          editAreaId: null,
          name: "",
          icon: "mdi:sofa",
          aliases: "",
          floorId: "",
          labels: new Set(),
          temperatureEntityId: "",
          humidityEntityId: "",
          origTemperatureEntityId: "",
          origHumidityEntityId: "",
        };
        this._render();
        break;
      case "edit-area": {
        const a = this._getAreaById(el.dataset.areaId);
        if (a) {
          this._areaModal = {
            editAreaId: a.area_id,
            name: a.name || "",
            icon: a.icon || "",
            aliases: (a.aliases || []).join(", "),
            floorId: a.floor_id || "",
            labels: new Set(a.labels || []),
            temperatureEntityId: a.temperature_entity_id || "",
            humidityEntityId: a.humidity_entity_id || "",
            origTemperatureEntityId: a.temperature_entity_id || "",
            origHumidityEntityId: a.humidity_entity_id || "",
          };
          this._render();
        }
        break;
      }
      case "delete-area":
        this._promptDeleteArea(el.dataset.areaId);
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
        await this._submitAreaModal();
        break;
      case "open-label-modal":
        this._labelModal = { editLabelId: null, name: "", color: "blue", icon: "mdi:tag", description: "" };
        this._render();
        break;
      case "edit-label": {
        const l = this._getLabelById(el.dataset.labelId);
        if (l) {
          this._labelModal = {
            editLabelId: l.label_id,
            name: l.name || "",
            color: l.color || "blue",
            icon: l.icon || "",
            description: l.description || "",
          };
          this._render();
        }
        break;
      }
      case "delete-label":
        this._promptDeleteLabel(el.dataset.labelId);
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
        await this._submitLabelModal();
        break;
      case "open-yaml":
        this._yamlModal = {
          tab: el.dataset.tab || "export",
          scope: "visible",
          importText: "",
          parsedDiff: null,
          parseError: null,
        };
        this._render();
        break;
      case "close-yaml":
        this._yamlModal = null;
        this._render();
        break;
      case "set-yaml-tab":
        if (this._yamlModal) {
          this._yamlModal.tab = el.dataset.tab;
          this._render();
        }
        break;
      case "set-export-scope":
        if (this._yamlModal) {
          this._yamlModal.scope = el.dataset.scope;
          this._render();
        }
        break;
      case "copy-yaml":
        await this._copyText(this._generateDevicesYaml(this._yamlModal?.scope || "visible"));
        break;
      case "download-yaml":
        this._downloadYaml(this._generateDevicesYaml(this._yamlModal?.scope || "visible"));
        break;
      case "trigger-yaml-upload":
        this.shadowRoot?.querySelector('input[data-field="yaml-file-input"]')?.click();
        break;
      case "parse-yaml-import":
        this._parseYamlImport();
        break;
      case "yaml-toggle-diff":
        if (this._yamlModal?.parsedDiff) {
          const item = this._yamlModal.parsedDiff.diffs[Number(el.dataset.idx)];
          if (item) item.checked = !item.checked;
          this._render();
        }
        break;
      case "yaml-toggle-rename":
        if (this._yamlModal?.parsedDiff) {
          const item = this._yamlModal.parsedDiff.diffs[Number(el.dataset.idx)];
          if (item) item.allowEntityIdRename = !item.allowEntityIdRename;
          this._render();
        }
        break;
      case "apply-yaml-import":
        await this._applyYamlImport();
        break;
      case "flash-light":
        await this._flashLight(el.dataset.entityId);
        break;
      case "hold-light":
        await this._holdLightOn(el.dataset.entityId);
        break;
      case "skip-flash-next":
        await this._skipAndFlashNext();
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
      case "card-head-click":
        if (this._selectMode) {
          this._toggleSelectDevice(el.dataset.deviceId);
        } else {
          await this._openEditor(el.dataset.deviceId, false);
        }
        break;
      case "open-editor":
        await this._openEditor(el.dataset.deviceId, false);
        break;
      case "close-editor":
        if (!this._saving) {
          const closingDraft = this._editor;
          this._editor = null;
          this._stopEditorLiveListener();
          this._clearTriggeredEntities();
          await this._restoreEditorTests(closingDraft);
          this._render();
        }
        break;
      case "editor-guard-all-relays":
        this._guardAllRelays();
        break;
      case "editor-hide-non-core":
        this._hideNonCoreEntities();
        break;
      case "editor-quick-key":
        this._applyQuickKeyName(Number(el.dataset.idx), el.dataset.keyLabel);
        break;
      case "editor-fix-area-prefix":
        this._applyAreaPrefixFix(el.dataset.oldArea, el.dataset.newArea);
        break;
      case "editor-disable-device":
        this._promptDisableDevice(el.dataset.deviceId);
        break;
      case "editor-set-entity-filter":
        this._editorEntityFilter = el.dataset.filter || "all";
        this._render();
        break;
      case "editor-revert-smart":
        this._revertSmartPrefill();
        break;
      case "editor-toggle-advanced":
        if (this._editor) {
          this._editor.advancedOpen = !this._editor.advancedOpen;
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
      case "toggle-identify-entities":
        this._showIdentifyEntities = !this._showIdentifyEntities;
        this._render();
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
        const skipSession = Boolean(this._confirmDialog?.skipChecked);
        this._confirmDialog = null;
        this._render();
        if (typeof fn === "function") await fn(skipSession);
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
      case "yaml-import-text":
        if (this._yamlModal) this._yamlModal.importText = el.value;
        break;
      case "editor-entity-search":
        this._editorEntitySearch = el.value;
        this._renderEditorEntitiesOnly();
        break;
      case "batch-rename-template":
        if (this._batchModal?.kind === "rename") {
          this._batchModal.template = el.value;
          this._renderBatchRenamePreviewOnly();
        }
        break;
      case "batch-rename-start":
        if (this._batchModal?.kind === "rename") {
          this._batchModal.startNum = Math.max(1, Number(el.value) || 1);
          this._renderBatchRenamePreviewOnly();
        }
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
      case "walk-area-select":
        this._walkAreaId = el.value;
        this._render();
        break;
      case "integration-filter":
        this._integrationFilter = el.value;
        this._render();
        break;
      case "hub-filter":
        this._hubFilter = el.value;
        this._render();
        break;
      case "model-filter":
        this._modelFilter = el.value;
        this._render();
        break;
      case "sort-by":
        this._sortBy = el.value;
        this._render();
        break;
      case "group-by":
        this._groupBy = el.value;
        this._render();
        break;
      case "hide-virtual":
        this._hideVirtual = el.checked;
        this._recomputeAudit();
        this._render();
        break;
      case "area-floor":
        if (this._areaModal) this._areaModal.floorId = el.value;
        break;
      case "area-temp-sensor":
        if (this._areaModal) this._areaModal.temperatureEntityId = el.value;
        break;
      case "area-hum-sensor":
        if (this._areaModal) this._areaModal.humidityEntityId = el.value;
        break;
      case "batch-rename-update-ids":
        if (this._batchModal?.kind === "rename") {
          this._batchModal.updateEntityIds = el.checked;
          this._renderBatchRenamePreviewOnly();
        }
        break;
      case "ai-agent-select":
        if (this._aiModal) {
          this._aiModal.selectedAgentId = el.value;
          saveAgentId(el.value);
          this._render();
        }
        break;
      case "yaml-file-input": {
        const file = el.files?.[0];
        if (file && this._yamlModal) {
          const reader = new FileReader();
          reader.onload = () => {
            this._yamlModal.importText = String(reader.result || "");
            this._parseYamlImport();
          };
          reader.readAsText(file);
        }
        break;
      }
      case "editor-auto-hide-identify":
        if (this._editor) {
          this._editor.autoHideIdentify = el.checked;
          this._render();
        }
        break;
      case "editor-entity-assist":
        if (this._editor) {
          const ent = this._editor.entities[Number(el.dataset.idx)];
          if (ent) {
            ent.assistExpose = el.checked;
            this._render();
          }
        }
        break;
      case "confirm-skip-check":
        if (this._confirmDialog) {
          this._confirmDialog.skipChecked = el.checked;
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
    const lang = this._lang === "en" ? "en" : "zh";
    for (const el of this.shadowRoot.querySelectorAll("[data-live-state]")) {
      const eid = el.dataset.liveState;
      const st = this._hass.states[eid];
      if (!st) continue;
      const domain = getDomain(eid);
      const compact = el.dataset.liveCompact === "1";
      const isIdentify = el.dataset.isIdentify === "1";
      const gangPrefix = el.dataset.gangPrefix || "";
      const info = formatEntityState({
        domain,
        state: st.state,
        attributes: st.attributes,
        isIdentify,
        lang,
        compact,
      });
      const baseClass = el.classList.contains("qo-live-pill") ? "qo-live-pill" : "qo-state-pill";
      const displayText = gangPrefix ? `${gangPrefix} ${info.text}` : info.text;
      el.className = `${baseClass} ${info.tone}`;
      el.innerHTML = `${info.iconName ? icon(info.iconName, "qo-ic qo-ic-sm") : ""}<span>${escapeHtml(displayText)}</span>`;
    }
  }

  // -------------------- Render Helpers --------------------

  _renderToggleSwitch({
    field,
    idx,
    checked,
    disabled,
    label,
    muted = false,
    iconOn = "",
    iconOff = "",
    showStateBadge = false,
  }) {
    const idxAttr = idx !== undefined ? `data-idx="${idx}"` : "";
    const icName = checked ? iconOn || iconOff : iconOff || iconOn;
    const badgeHtml = showStateBadge
      ? `<span class="qo-switch-badge">${escapeHtml(checked ? this._t.stateOnShort : this._t.stateOffShort)}</span>`
      : "";
    return `
      <label class="qo-switch-label ${muted ? "muted" : ""} ${checked ? "is-on" : ""}">
        <span class="qo-switch">
          <input type="checkbox" data-field="${escapeHtml(field)}" ${idxAttr} ${checked ? "checked" : ""} ${disabled ? "disabled" : ""} />
          <span class="qo-switch-track"></span>
        </span>
        <span class="qo-switch-text">
          ${icName ? icon(icName, "qo-ic qo-ic-sm") : ""}
          <span>${label}</span>
          ${badgeHtml}
        </span>
      </label>`;
  }

  _renderDiffRowHtml(ch) {
    const lang = this._lang === "en" ? "en" : "zh";
    const fieldMeta = formatDiffField(ch.field, lang);
    const oldFmt = formatDiffValue(fieldMeta.baseKey, ch.oldVal, { lang, labels: this._labels });
    const newFmt = formatDiffValue(fieldMeta.baseKey, ch.newVal, { lang, labels: this._labels });
    return `
      <div class="qo-diff-row">
        <span class="qo-diff-key">${icon(fieldMeta.iconName, "qo-ic qo-ic-sm")}<span>${escapeHtml(fieldMeta.label)}</span></span>
        <span class="qo-diff-old">${oldFmt.iconName ? icon(oldFmt.iconName, "qo-ic qo-ic-sm") : ""}<span>${escapeHtml(oldFmt.text)}</span></span>
        <span class="qo-diff-arrow">→</span>
        <span class="qo-diff-new">${newFmt.iconName ? icon(newFmt.iconName, "qo-ic qo-ic-sm") : ""}<span>${escapeHtml(newFmt.text)}</span></span>
      </div>`;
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
            ${icon("edit")}${escapeHtml(this._t.editNow)}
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
    const cat = getDeviceCategory(caps.ents, this._hass?.states, device);
    const isHub = isHubBridgeDevice(device, this._devices, caps.ents, this._hass?.states);
    const liveBadges = this._getDeviceLiveBadges(caps.ents);
    if (isHub) {
      liveBadges.unshift({ text: t.hubBridgeBadge, cls: "info", iconName: "hub" });
    }
    const entitySummary = this._formatEntitySummary(caps.ents);
    const isSelected = this._selectedIds.has(device.id);

    const metaParts = [device.model, this._getDeviceIntegrationLabel(device), entitySummary].filter(Boolean);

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

    const quickButtons = [];
    const isSwitchOrRemoteOnly =
      caps.isWallSwitch ||
      (!caps.lights[0] &&
        !caps.covers[0] &&
        (caps.relays.length > 0 || caps.switches.length > 0 || caps.events.length > 0));
    if (caps.lights[0]) {
      const lid = caps.lights[0].entity_id;
      const isHeld = this._heldLightIds.has(lid);
      const active = this._activeTests.has(lid) && !isHeld;
      quickButtons.push(
        `<button class="qo-btn qo-btn-sm ${active ? "qo-btn-warn" : "qo-btn-tonal"}" data-action="flash-light" data-entity-id="${escapeHtml(lid)}">${icon(active ? "undo" : "bolt")}${
          active ? escapeHtml(t.flashing) : escapeHtml(t.flashLight(this._flashSeconds))
        }</button>`,
        `<button class="qo-btn qo-btn-sm ${isHeld ? "qo-btn-warn" : "qo-btn-ghost"}" data-action="hold-light" data-entity-id="${escapeHtml(lid)}">${icon(isHeld ? "undo" : "pin")}${
          isHeld ? escapeHtml(t.holdingLight) : escapeHtml(t.holdLightOn)
        }</button>`
      );
    }
    if (caps.covers[0]) {
      quickButtons.push(
        `<button class="qo-btn qo-btn-sm qo-btn-tonal" data-action="jog-cover" data-entity-id="${escapeHtml(caps.covers[0].entity_id)}">${icon("cover")}${escapeHtml(t.jogCover)}</button>`
      );
    }
    if (isSwitchOrRemoteOnly) {
      quickButtons.push(
        `<button class="qo-btn qo-btn-sm ${this._liveEnabled ? "qo-btn-live-on" : "qo-btn-tonal"}" data-action="start-live-catch">${icon("radio")}${escapeHtml(t.catchSwitchBtn)}</button>`
      );
    }
    const primaryRelay = caps.relays[0] || caps.switches[0];
    if (primaryRelay && !caps.lights[0] && !caps.covers[0]) {
      const swId = primaryRelay.entity_id;
      const swActive = this._activeTests.has(swId);
      quickButtons.push(
        `<button class="qo-btn qo-btn-sm qo-btn-warn" data-action="test-switch" data-entity-id="${escapeHtml(swId)}" data-name="${escapeHtml(displayName)}">${icon(swActive ? "undo" : "warn")}${
          swActive ? escapeHtml(t.flashing) : escapeHtml(t.testSwitch(this._flashSeconds))
        }</button>`
      );
    }
    if (caps.identifies[0]) {
      quickButtons.push(
        `<button class="qo-btn qo-btn-sm ${isSwitchOrRemoteOnly ? "qo-btn-ghost" : ""}" data-action="press-identify" data-entity-id="${escapeHtml(caps.identifies[0].entity_id)}">${icon("bell")}${escapeHtml(t.identify)}</button>`
      );
    }

    return `
      <article class="qo-card ${isSelected ? "selected" : ""}">
        <div class="qo-card-head" data-action="card-head-click" data-device-id="${escapeHtml(device.id)}">
          <div class="qo-card-lead">
            ${
              this._selectMode
                ? `<button type="button" class="qo-check-btn ${isSelected ? "checked" : ""}" data-action="toggle-select-device" data-device-id="${escapeHtml(device.id)}" aria-label="${escapeHtml(t.ariaSelect)}">${icon("check")}</button>`
                : ""
            }
            <span class="qo-cat-badge ${cat.cssClass}">${icon(cat.iconName)}</span>
            <div class="qo-card-title-group">
              <div class="qo-card-name">
                <span class="qo-status-dot ${needs ? "todo" : "done"}"></span>
                <span>${escapeHtml(displayName)}</span>
              </div>
              <div class="qo-card-meta">${escapeHtml(metaParts.join(" · "))}</div>
            </div>
          </div>
          <span class="qo-area-tag ${area ? "" : "empty"}">
            ${icon("room", "qo-ic qo-ic-sm")}
            <span>${area ? escapeHtml(area.name) : escapeHtml(t.unassignedArea)}</span>
          </span>
        </div>

        ${
          liveBadges.length > 0 || labelChips
            ? `<div class="qo-card-badges">
                ${liveBadges
                  .map(
                    (b) =>
                      `<span class="qo-live-pill ${escapeHtml(b.cls)}" ${
                        b.entityId
                          ? `data-live-state="${escapeHtml(b.entityId)}" data-live-compact="1"${
                              b.gangPrefix ? ` data-gang-prefix="${escapeHtml(b.gangPrefix)}"` : ""
                            }`
                          : ""
                      }>${b.iconName ? icon(b.iconName, "qo-ic qo-ic-sm") : ""}<span>${escapeHtml(b.text)}</span></span>`
                  )
                  .join("")}
                ${labelChips}
              </div>`
            : ""
        }

        <div class="qo-card-footer">
          <div class="qo-card-quick">${quickButtons.join("")}</div>
          <button class="qo-btn qo-btn-sm ${needs ? "qo-btn-primary" : ""}" data-action="open-editor" data-device-id="${escapeHtml(device.id)}">
            ${icon("edit")}${escapeHtml(t.edit)}
          </button>
        </div>
      </article>`;
  }

  _renderGroupSection(title, list) {
    const idsCsv = list.map((d) => d.id).join(",");
    return `
      <div class="qo-group-title">
        <span>${escapeHtml(title)}</span>
        <div class="qo-group-right">
          ${
            this._selectMode
              ? `<button type="button" class="qo-btn qo-btn-ghost qo-btn-sm" data-action="select-group" data-ids="${escapeHtml(idsCsv)}">${icon("checkSquare", "qo-ic qo-ic-sm")}${escapeHtml(this._t.batchSelectGroup)}</button>`
              : ""
          }
          <span>${list.length}</span>
        </div>
      </div>
      <div class="qo-grid">${list.map((d) => this._renderDeviceCardHtml(d)).join("")}</div>`;
  }

  _renderDevicesSectionHtml(filtered) {
    if (filtered.length === 0) {
      return `<div class="qo-empty">${escapeHtml(this._t.noDevices)}</div>`;
    }

    if (this._groupBy === "model") {
      const groups = new Map();
      for (const d of filtered) {
        const key = (d.model || "").trim() || this._t.unknownModel;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(d);
      }
      return Array.from(groups.entries())
        .sort((a, b) => b[1].length - a[1].length)
        .map(([model, list]) => this._renderGroupSection(model, list))
        .join("");
    }

    if (this._groupBy === "room") {
      const byArea = new Map();
      for (const d of filtered) {
        const key = this._getAreaById(d.area_id) ? d.area_id : "__UNASSIGNED__";
        if (!byArea.has(key)) byArea.set(key, []);
        byArea.get(key).push(d);
      }

      const chunks = [];
      // Unassigned always at top for fast onboarding
      if (byArea.has("__UNASSIGNED__")) {
        chunks.push(this._renderGroupSection(this._t.unassignedArea, byArea.get("__UNASSIGNED__")));
        byArea.delete("__UNASSIGNED__");
      }

      if (this._floors.length > 0) {
        const sortedFloors = [...this._floors].sort((a, b) => (a.level ?? 0) - (b.level ?? 0));
        const usedAreas = new Set();
        for (const fl of sortedFloors) {
          const floorAreas = this._areas.filter((a) => a.floor_id === fl.floor_id && byArea.has(a.area_id));
          if (floorAreas.length === 0) continue;
          chunks.push(`<div class="qo-floor-title">${icon("floor")}<span>${escapeHtml(fl.name)}</span></div>`);
          for (const a of floorAreas) {
            usedAreas.add(a.area_id);
            chunks.push(this._renderGroupSection(a.name, byArea.get(a.area_id)));
          }
        }
        const remAreas = this._areas.filter((a) => !usedAreas.has(a.area_id) && byArea.has(a.area_id));
        if (remAreas.length > 0) {
          if (chunks.length > 0) {
            chunks.push(`<div class="qo-floor-title">${icon("room")}<span>${escapeHtml(this._t.unassignedFloor)}</span></div>`);
          }
          for (const a of remAreas) {
            chunks.push(this._renderGroupSection(a.name, byArea.get(a.area_id)));
          }
        }
      } else {
        for (const a of this._areas) {
          if (byArea.has(a.area_id)) chunks.push(this._renderGroupSection(a.name, byArea.get(a.area_id)));
        }
      }
      return chunks.join("");
    }

    return `<div class="qo-grid">${filtered.map((d) => this._renderDeviceCardHtml(d)).join("")}</div>`;
  }

  _renderDeviceListOnly() {
    const slot = this.shadowRoot?.querySelector("#qo-device-list");
    if (slot) slot.innerHTML = this._renderDevicesSectionHtml(this._getFilteredDevices());
  }

  // -------------------- Modals Render --------------------

  _renderEditorEntityRowHtml(draft, { ent, idx }) {
    const t = this._t;
    const lang = this._lang === "en" ? "en" : "zh";
    const dev = draft.originalDevice;
    const states = this._hass?.states || {};
    const domain = getDomain(ent.origEntityId);
    const st = states[ent.origEntityId];
    const stInfo =
      st || domain === "button"
        ? formatEntityState({
            domain,
            state: st?.state,
            attributes: st?.attributes,
            isIdentify: ent.isIdentify,
            lang,
          })
        : null;
    const effectiveHidden = ent.isIdentify && draft.autoHideIdentify ? true : ent.hidden;
    const idReadonly = draft.entityIdLocked || draft.strategy === "keep" || ent.disabled;
    const trigInfo = this._triggeredEntities.get(ent.origEntityId) || null;
    const isRelay = isRelayLikeEntity(ent, dev, draft.entities, states);

    let inlineBtns = "";
    if (isRelay) {
      const swActive = this._activeTests.has(ent.origEntityId);
      inlineBtns = `
        <button class="qo-btn qo-btn-sm qo-btn-warn" data-action="test-switch" data-entity-id="${escapeHtml(ent.origEntityId)}" data-name="${escapeHtml(ent.name || draft.nameByUser)}">${icon(swActive ? "undo" : "warn")}${
          swActive ? escapeHtml(t.flashing) : escapeHtml(t.testSwitch(this._flashSeconds))
        }</button>
        <button class="qo-btn qo-btn-sm qo-btn-success" data-action="editor-always-on-guard" data-idx="${idx}">${icon("shield")}${escapeHtml(t.alwaysOnGuard)}</button>`;
    } else if (domain === "light") {
      const isHeld = this._heldLightIds.has(ent.origEntityId);
      const active = this._activeTests.has(ent.origEntityId) && !isHeld;
      inlineBtns = `
        <button class="qo-btn qo-btn-sm ${active ? "qo-btn-warn" : "qo-btn-tonal"}" data-action="flash-light" data-entity-id="${escapeHtml(ent.origEntityId)}">${icon(active ? "undo" : "bolt")}${
          active ? escapeHtml(t.flashing) : escapeHtml(t.flashLight(this._flashSeconds))
        }</button>
        <button class="qo-btn qo-btn-sm ${isHeld ? "qo-btn-warn" : "qo-btn-ghost"}" data-action="hold-light" data-entity-id="${escapeHtml(ent.origEntityId)}">${icon(isHeld ? "undo" : "pin")}${
          isHeld ? escapeHtml(t.holdingLight) : escapeHtml(t.holdLightOn)
        }</button>`;
    } else if (domain === "cover") {
      inlineBtns = `<button class="qo-btn qo-btn-sm qo-btn-tonal" data-action="jog-cover" data-entity-id="${escapeHtml(ent.origEntityId)}">${icon("cover")}${escapeHtml(t.jogCover)}</button>`;
    } else if (domain === "button") {
      inlineBtns = `<button class="qo-btn qo-btn-sm" data-action="press-identify" data-entity-id="${escapeHtml(ent.origEntityId)}">${icon(ent.isIdentify ? "bell" : "buttonPress")}${escapeHtml(ent.isIdentify ? t.identify : t.pressButton)}</button>`;
    }

    const quickKeysHtml =
      domain === "event" && !ent.disabled
        ? `<div class="qo-quick-keys">
            ${[t.quickKeyLeft, t.quickKeyCenter, t.quickKeyRight, t.quickKeySingle]
              .map(
                (label) =>
                  `<button type="button" class="qo-key-chip" data-action="editor-quick-key" data-idx="${idx}" data-key-label="${escapeHtml(label)}">${escapeHtml(label)}</button>`
              )
              .join("")}
          </div>`
        : "";

    return `
      <div class="qo-entity-card ${effectiveHidden ? "is-hidden" : ""} ${trigInfo ? "is-triggered" : ""}" data-entity-card="${escapeHtml(ent.origEntityId)}">
        <div class="qo-entity-top">
          <div class="qo-entity-title">
            <span class="qo-domain-pill ${getDomainTintClass(domain)}">
              ${icon(getDomainIcon(domain, ent.isIdentify), "qo-ic qo-ic-sm")}
              <span>${escapeHtml(getDomainLabel(domain, lang))}</span>
            </span>
            ${
              stInfo
                ? `<span class="qo-state-pill ${escapeHtml(stInfo.tone)}" data-live-state="${escapeHtml(ent.origEntityId)}" data-is-identify="${ent.isIdentify ? "1" : ""}">
                    ${stInfo.iconName ? icon(stInfo.iconName, "qo-ic qo-ic-sm") : ""}
                    <span>${escapeHtml(stInfo.text)}</span>
                  </span>`
                : ""
            }
            <span class="qo-trigger-slot">
              ${
                trigInfo
                  ? `<span class="qo-trigger-badge">${icon("sparkles", "qo-ic qo-ic-sm")}<span>${escapeHtml(t.justTriggered(trigInfo.detail))}</span></span>`
                  : ""
              }
            </span>
          </div>
          <div class="qo-card-quick">${inlineBtns}</div>
        </div>

        <div class="qo-entity-grid">
          <div class="qo-field">
            <label class="qo-label">${icon("edit", "qo-ic qo-ic-sm")}${escapeHtml(t.entityNameLabel)}</label>
            <input class="qo-input" type="text" data-field="editor-entity-name" data-idx="${idx}"
              value="${escapeHtml(ent.name)}"
              placeholder="${escapeHtml(draft.isSinglePrimary && !ent.isIdentify ? t.entityNamePlaceholderSingle : t.entityNamePlaceholderMulti)}"
              ${ent.disabled ? "disabled" : ""} />
            ${quickKeysHtml}
          </div>
          <div class="qo-field">
            <label class="qo-label">${icon(idReadonly ? "lock" : "hash", "qo-ic qo-ic-sm")}${escapeHtml(t.entityIdLabel)}</label>
            <input class="qo-input" type="text" data-field="editor-entity-id" data-idx="${idx}"
              value="${escapeHtml(ent.newEntityId)}" ${idReadonly ? "disabled" : ""} />
          </div>
        </div>

        <div class="qo-field">
          <label class="qo-label">${icon("message", "qo-ic qo-ic-sm")}${escapeHtml(t.aliasesLabel)}</label>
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
                  iconOn: "mic",
                  iconOff: "micOff",
                  showStateBadge: true,
                })
              : ""
          }
          ${this._renderToggleSwitch({
            field: "editor-entity-hidden",
            idx,
            checked: effectiveHidden,
            disabled: (ent.isIdentify && draft.autoHideIdentify) || ent.disabled,
            label: escapeHtml(t.hiddenToggle),
            iconOn: "eyeOff",
            iconOff: "eye",
            showStateBadge: true,
          })}
        </div>

        ${
          this._labels.length > 0
            ? `<div class="qo-tags-row">${this._renderLabelChips(ent.labels, "editor-toggle-entity-label", `data-idx="${idx}"`)}</div>`
            : ""
        }
      </div>`;
  }

  _getEditorFilteredNormalEntities(draft) {
    const normalActive = draft.entities
      .map((ent, idx) => ({ ent, idx }))
      .filter(({ ent }) => !ent.disabled && !ent.isIdentify);
    const filter = this._editorEntityFilter || "all";
    const q = (this._editorEntitySearch || "").trim().toLowerCase();

    return normalActive.filter(({ ent }) => {
      const dom = getDomain(ent.origEntityId);
      if (filter === "core") {
        if (!CORE_CONTROLLABLE_DOMAINS.includes(dom) && dom !== "camera") return false;
      } else if (filter === "events") {
        if (dom !== "event" && dom !== "button" && !(dom === "sensor" && /_action$/i.test(ent.origEntityId))) {
          return false;
        }
      } else if (filter === "sensors") {
        if (!["sensor", "binary_sensor", "number", "select", "text", "update"].includes(dom)) return false;
      } else if (filter === "hidden") {
        if (!ent.hidden) return false;
      }
      if (q) {
        const hay = `${ent.origEntityId} ${ent.newEntityId} ${ent.name} ${ent.originalName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  _renderEditorEntitiesListHtml(draft) {
    const items = this._getEditorFilteredNormalEntities(draft);
    if (items.length === 0) {
      return `<div class="qo-empty" style="padding:20px;">${escapeHtml(this._t.noDevices)}</div>`;
    }
    return items.map((item) => this._renderEditorEntityRowHtml(draft, item)).join("");
  }

  _renderEditorEntitiesOnly() {
    if (!this._editor || !this.shadowRoot) return;
    const slot = this.shadowRoot.querySelector("#qo-editor-entity-list");
    if (slot) slot.innerHTML = this._renderEditorEntitiesListHtml(this._editor);
  }

  _renderEditorModalHtml() {
    const draft = this._editor;
    if (!draft) return "";
    const t = this._t;
    const dev = draft.originalDevice;
    const states = this._hass?.states || {};
    const caps = this._getDeviceQuickCaps(dev.id);
    const allIndexed = draft.entities.map((ent, idx) => ({ ent, idx }));
    const normalActiveEntities = allIndexed.filter(({ ent }) => !ent.disabled && !ent.isIdentify);
    const identifyEntities = allIndexed.filter(({ ent }) => !ent.disabled && ent.isIdentify);
    const disabledEntities = allIndexed.filter(({ ent }) => ent.disabled);
    const primaryEntObj = pickPrimaryEntity(draft.entities, states);
    const primaryItem =
      (primaryEntObj && normalActiveEntities.find(({ ent }) => ent === primaryEntObj)) ||
      normalActiveEntities[0] ||
      null;
    const autoHideLabel =
      identifyEntities.length > 1
        ? t.autoHideIdentifyCount(identifyEntities.length)
        : t.autoHideIdentify;

    const headerQuick = [];
    if (caps.lights[0]) {
      const lid = caps.lights[0].entity_id;
      const isHeld = this._heldLightIds.has(lid);
      const active = this._activeTests.has(lid) && !isHeld;
      headerQuick.push(
        `<button class="qo-btn qo-btn-sm ${active ? "qo-btn-warn" : "qo-btn-tonal"}" data-action="flash-light" data-entity-id="${escapeHtml(lid)}">${icon(active ? "undo" : "bolt")}${
          active ? escapeHtml(t.flashing) : escapeHtml(t.flashLight(this._flashSeconds))
        }</button>`,
        `<button class="qo-btn qo-btn-sm ${isHeld ? "qo-btn-warn" : "qo-btn-ghost"}" data-action="hold-light" data-entity-id="${escapeHtml(lid)}">${icon(isHeld ? "undo" : "pin")}${
          isHeld ? escapeHtml(t.holdingLight) : escapeHtml(t.holdLightOn)
        }</button>`
      );
    }
    if (caps.covers[0]) {
      headerQuick.push(
        `<button class="qo-btn qo-btn-sm qo-btn-tonal" data-action="jog-cover" data-entity-id="${escapeHtml(caps.covers[0].entity_id)}">${icon("cover")}${escapeHtml(t.jogCover)}</button>`
      );
    }
    const isSwitchOrRemoteDev =
      caps.isWallSwitch ||
      (!caps.lights[0] &&
        !caps.covers[0] &&
        (caps.relays.length > 0 || caps.switches.length > 0 || caps.events.length > 0));
    const headerRelay = caps.relays[0] || caps.switches[0];
    if (headerRelay && !caps.lights[0] && !caps.covers[0]) {
      const swId = headerRelay.entity_id;
      const swActive = this._activeTests.has(swId);
      headerQuick.push(
        `<button class="qo-btn qo-btn-sm qo-btn-warn" data-action="test-switch" data-entity-id="${escapeHtml(swId)}" data-name="${escapeHtml(draft.nameByUser || dev.name || swId)}">${icon(swActive ? "undo" : "warn")}${
          swActive ? escapeHtml(t.flashing) : escapeHtml(t.testSwitch(this._flashSeconds))
        }</button>`
      );
    }
    if (caps.identifies[0]) {
      headerQuick.push(
        `<button class="qo-btn qo-btn-sm ${isSwitchOrRemoteDev ? "qo-btn-ghost" : ""}" data-action="press-identify" data-entity-id="${escapeHtml(caps.identifies[0].entity_id)}">${icon("bell")}${escapeHtml(t.identify)}</button>`
      );
    }

    const curArea = this._getAreaById(draft.areaId);
    const areaMismatch = curArea
      ? detectAreaNameMismatch(draft.nameByUser, curArea.name, this._areas)
      : null;

    const relayItems = normalActiveEntities.filter(({ ent }) =>
      isRelayLikeEntity(ent, dev, draft.entities, states)
    );
    const showGuardAllRelays =
      relayItems.length >= 2 || (caps.isWallSwitch && relayItems.length >= 1);
    const nonCoreCount = normalActiveEntities.filter(({ ent }) =>
      this._isNonCoreSecondaryEntity(ent)
    ).length;

    const showEntityFilterBar = normalActiveEntities.length > 6;
    const countCore = normalActiveEntities.filter(({ ent }) => {
      const dom = getDomain(ent.origEntityId);
      return CORE_CONTROLLABLE_DOMAINS.includes(dom) || dom === "camera";
    }).length;
    const countEvents = normalActiveEntities.filter(({ ent }) => {
      const dom = getDomain(ent.origEntityId);
      return dom === "event" || dom === "button" || (dom === "sensor" && /_action$/i.test(ent.origEntityId));
    }).length;
    const countSensors = normalActiveEntities.filter(({ ent }) =>
      ["sensor", "binary_sensor", "number", "select", "text", "update"].includes(getDomain(ent.origEntityId))
    ).length;
    const countHidden = normalActiveEntities.filter(({ ent }) => ent.hidden).length;

    const currentList = this._getFilteredDevices();
    const hasNextLight = currentList.some(
      (d) => d.id !== draft.deviceId && this._isDeviceNeedsSetup(d) && this._getDeviceQuickCaps(d.id).lights.length > 0
    );
    const devCat = getDeviceCategory(caps.ents, states, dev);

    return `
      <div class="qo-backdrop">
        <div class="qo-sheet" role="dialog" aria-modal="true">
          <div class="qo-sheet-header">
            <div style="display:flex;align-items:center;gap:10px;min-width:0;">
              <span class="qo-cat-badge ${devCat.cssClass}">${icon(devCat.iconName)}</span>
              <div style="min-width:0;">
                <h3 class="qo-sheet-title">${escapeHtml(dev.name_by_user || dev.name || dev.id)}</h3>
                <div class="qo-sheet-sub">
                  ${escapeHtml([dev.manufacturer, dev.model, this._getDeviceIntegrationLabel(dev)].filter(Boolean).join(" · "))}
                </div>
              </div>
            </div>
            <div class="qo-card-quick">
              ${headerQuick.join("")}
              <button class="qo-btn qo-btn-ai qo-btn-sm" data-action="ai-suggest-single">${icon("sparkles")}${escapeHtml(t.aiSuggestBtn)}</button>
              <button class="qo-btn qo-btn-ghost qo-btn-icon" data-action="close-editor" aria-label="${escapeHtml(t.ariaClose)}">${icon("close")}</button>
            </div>
          </div>

          <div class="qo-sheet-body">
            ${
              draft.smartPrefilled
                ? `<div class="qo-smart-bar">
                    <div class="qo-smart-info">
                      <span class="qo-smart-title">${icon("sparkles")}${escapeHtml(t.smartBannerTitle)}</span>
                      <span class="qo-smart-reasons">${escapeHtml(draft.smartReasons.join(" · "))}</span>
                    </div>
                    <button type="button" class="qo-btn qo-btn-ghost qo-btn-sm" data-action="editor-revert-smart">${icon("undo")}${escapeHtml(t.smartRestoreBtn)}</button>
                  </div>`
                : ""
            }

            <div class="qo-section">
              <div class="qo-section-head">
                <span class="qo-section-title">${icon("room", "qo-ic qo-ic-sm")}${escapeHtml(t.editorRoom)}</span>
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
                <span class="qo-section-title">${icon("catDevice", "qo-ic qo-ic-sm")}${escapeHtml(t.editorDevice)}</span>
                <button type="button" class="qo-btn qo-btn-ghost qo-btn-sm" data-action="open-label-modal">${icon("plus")}${escapeHtml(t.newLabel)}</button>
              </div>
              <div class="qo-field">
                <label class="qo-label">${icon("edit", "qo-ic qo-ic-sm")}${escapeHtml(t.deviceNameLabel)}</label>
                <div class="qo-field-row">
                  <input class="qo-input" type="text" data-field="editor-device-name"
                    value="${escapeHtml(draft.nameByUser)}" placeholder="${escapeHtml(t.deviceNamePlaceholder)}" />
                  ${
                    draft.areaId
                      ? `<button type="button" class="qo-btn qo-btn-sm" data-action="editor-prepend-area">${icon("room", "qo-ic qo-ic-sm")}${escapeHtml(t.prependAreaBtn)}</button>`
                      : ""
                  }
                </div>
                ${
                  areaMismatch && curArea
                    ? `<div class="qo-prefix-bar">
                        <span>${icon("warn", "qo-ic qo-ic-sm")} ${escapeHtml(t.auditRuleAreaMismatch)}</span>
                        <button type="button" class="qo-btn qo-btn-primary qo-btn-sm" data-action="editor-fix-area-prefix"
                          data-old-area="${escapeHtml(areaMismatch.matchedAreaName)}"
                          data-new-area="${escapeHtml(curArea.name)}">
                          ${icon("wrench", "qo-ic qo-ic-sm")}${escapeHtml(t.areaPrefixFixBtn(areaMismatch.matchedAreaName, curArea.name))}
                        </button>
                      </div>`
                    : ""
                }
              </div>

              ${
                !draft.advancedOpen && primaryItem
                  ? `
                    ${
                      this._labels.length > 0
                        ? `<div class="qo-field">
                            <label class="qo-label">${icon("tag", "qo-ic qo-ic-sm")}${escapeHtml(t.editorQuickLabelsLabel)}</label>
                            <div class="qo-tags-row">${this._renderLabelChips(primaryItem.ent.labels, "editor-toggle-entity-label", `data-idx="${primaryItem.idx}"`)}</div>
                          </div>`
                        : ""
                    }
                    <div class="qo-entity-toggles">
                      ${
                        this._exposeApiSupported
                          ? this._renderToggleSwitch({
                              field: "editor-entity-assist",
                              idx: primaryItem.idx,
                              checked: primaryItem.ent.assistExpose && !primaryItem.ent.hidden,
                              disabled: primaryItem.ent.hidden || primaryItem.ent.disabled,
                              label: escapeHtml(t.editorQuickAssistLabel),
                              iconOn: "mic",
                              iconOff: "micOff",
                              showStateBadge: true,
                            })
                          : ""
                      }
                      ${
                        isRelayLikeEntity(primaryItem.ent, dev, draft.entities, states)
                          ? `<button type="button" class="qo-btn qo-btn-sm qo-btn-success" data-action="editor-always-on-guard" data-idx="${primaryItem.idx}">${icon("shield")}${escapeHtml(t.alwaysOnGuard)}</button>`
                          : ""
                      }
                    </div>
                    ${
                      identifyEntities.length > 0
                        ? this._renderToggleSwitch({
                            field: "editor-auto-hide-identify",
                            checked: draft.autoHideIdentify,
                            label: escapeHtml(autoHideLabel),
                            iconOn: "eyeOff",
                            iconOff: "bell",
                            showStateBadge: true,
                          })
                        : ""
                    }
                  `
                  : this._labels.length > 0
                  ? `<div class="qo-field">
                      <label class="qo-label">${icon("tag", "qo-ic qo-ic-sm")}${escapeHtml(t.deviceLabelsLabel)}</label>
                      <div class="qo-tags-row">${this._renderLabelChips(draft.deviceLabels, "editor-toggle-device-label")}</div>
                      <div class="qo-hint">${escapeHtml(t.deviceLabelsHint)}</div>
                    </div>`
                  : ""
              }
            </div>

            <button type="button" class="qo-btn qo-accordion-btn" data-action="editor-toggle-advanced">
              <span style="display:inline-flex;align-items:center;gap:6px;">${icon("sliders", "qo-ic qo-ic-sm")}${escapeHtml(draft.advancedOpen ? t.collapseAdvanced : t.expandAdvanced)}</span>
              ${icon(draft.advancedOpen ? "chevronUp" : "chevronDown")}
            </button>

            ${
              draft.advancedOpen
                ? `<div class="qo-section">
                    <div class="qo-section-head">
                      <span class="qo-section-title">${icon("sliders", "qo-ic qo-ic-sm")}${escapeHtml(t.editorEntities)}</span>
                      <div class="qo-segmented">
                        <button type="button" class="qo-seg-btn ${draft.strategy === "smart" ? "active" : ""}" data-action="editor-set-strategy" data-strategy="smart">${icon("sparkles", "qo-ic qo-ic-sm")}${escapeHtml(t.strategySmart)}</button>
                        <button type="button" class="qo-seg-btn ${draft.strategy === "keep" ? "active" : ""}" data-action="editor-set-strategy" data-strategy="keep">${icon("lock", "qo-ic qo-ic-sm")}${escapeHtml(t.strategyKeep)}</button>
                        <button type="button" class="qo-seg-btn ${draft.strategy === "manual" ? "active" : ""}" data-action="editor-set-strategy" data-strategy="manual">${icon("edit", "qo-ic qo-ic-sm")}${escapeHtml(t.strategyManual)}</button>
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
                      isSwitchOrRemoteDev
                        ? `<div class="qo-listen-tip">${icon("radio")}<span>${escapeHtml(t.editorSwitchListenHint)}</span></div>`
                        : ""
                    }

                    ${
                      showGuardAllRelays || nonCoreCount > 0
                        ? `<div class="qo-card-quick">
                            ${
                              showGuardAllRelays
                                ? `<button type="button" class="qo-btn qo-btn-sm qo-btn-success" data-action="editor-guard-all-relays">${icon("shield")}${escapeHtml(t.guardAllRelaysBtn(relayItems.length))}</button>`
                                : ""
                            }
                            ${
                              nonCoreCount > 0
                                ? `<button type="button" class="qo-btn qo-btn-sm qo-btn-tonal" data-action="editor-hide-non-core">${icon("eyeOff")}${escapeHtml(t.hideNonCoreBtn(nonCoreCount))}</button>`
                                : ""
                            }
                          </div>`
                        : ""
                    }

                    ${
                      identifyEntities.length > 0
                        ? this._renderToggleSwitch({
                            field: "editor-auto-hide-identify",
                            checked: draft.autoHideIdentify,
                            label: escapeHtml(autoHideLabel),
                            iconOn: "eyeOff",
                            iconOff: "bell",
                            showStateBadge: true,
                          })
                        : ""
                    }

                    ${
                      showEntityFilterBar
                        ? `<div class="qo-ent-toolbar">
                            <div class="qo-ent-filter-row">
                              <div class="qo-pill-bar">
                                <button type="button" class="qo-filter-pill ${this._editorEntityFilter === "all" ? "active" : ""}" data-action="editor-set-entity-filter" data-filter="all">${escapeHtml(t.entityFilterAll)} (${normalActiveEntities.length})</button>
                                ${countCore > 0 ? `<button type="button" class="qo-filter-pill ${this._editorEntityFilter === "core" ? "active" : ""}" data-action="editor-set-entity-filter" data-filter="core">${escapeHtml(t.entityFilterCore)} (${countCore})</button>` : ""}
                                ${countEvents > 0 ? `<button type="button" class="qo-filter-pill ${this._editorEntityFilter === "events" ? "active" : ""}" data-action="editor-set-entity-filter" data-filter="events">${escapeHtml(t.entityFilterEvents)} (${countEvents})</button>` : ""}
                                ${countSensors > 0 ? `<button type="button" class="qo-filter-pill ${this._editorEntityFilter === "sensors" ? "active" : ""}" data-action="editor-set-entity-filter" data-filter="sensors">${escapeHtml(t.entityFilterSensors)} (${countSensors})</button>` : ""}
                                ${countHidden > 0 ? `<button type="button" class="qo-filter-pill ${this._editorEntityFilter === "hidden" ? "active" : ""}" data-action="editor-set-entity-filter" data-filter="hidden">${escapeHtml(t.entityFilterHidden)} (${countHidden})</button>` : ""}
                              </div>
                            </div>
                            <input class="qo-input" type="search" data-field="editor-entity-search"
                              value="${escapeHtml(this._editorEntitySearch)}"
                              placeholder="${escapeHtml(t.entitySearchPlaceholder)}" />
                          </div>`
                        : ""
                    }

                    <div id="qo-editor-entity-list" style="display:flex;flex-direction:column;gap:10px;">
                      ${this._renderEditorEntitiesListHtml(draft)}
                    </div>

                    ${
                      identifyEntities.length > 0
                        ? `<div>
                            <button type="button" class="qo-btn qo-btn-ghost qo-btn-sm" data-action="toggle-identify-entities">
                              ${icon(this._showIdentifyEntities ? "chevronUp" : "bell", "qo-ic qo-ic-sm")}
                              ${escapeHtml(this._showIdentifyEntities ? t.hideIdentifyEntities : t.showIdentifyEntities(identifyEntities.length))}
                            </button>
                          </div>
                          ${this._showIdentifyEntities ? identifyEntities.map((it) => this._renderEditorEntityRowHtml(draft, it)).join("") : ""}`
                        : ""
                    }

                    ${
                      disabledEntities.length > 0
                        ? `<div>
                            <button type="button" class="qo-btn qo-btn-ghost qo-btn-sm" data-action="toggle-disabled-entities">
                              ${icon(this._showDisabledEntities ? "eyeOff" : "eye", "qo-ic qo-ic-sm")}
                              ${escapeHtml(this._showDisabledEntities ? t.hideDisabled : t.showDisabled(disabledEntities.length))}
                            </button>
                          </div>
                          ${this._showDisabledEntities ? disabledEntities.map((it) => this._renderEditorEntityRowHtml(draft, it)).join("") : ""}`
                        : ""
                    }
                  </div>`
                : ""
            }
          </div>

          <div class="qo-sheet-footer">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <button type="button" class="qo-btn qo-btn-ghost" data-action="close-editor" ${this._saving ? "disabled" : ""}>
                ${escapeHtml(t.cancel)}
              </button>
              <button type="button" class="qo-btn qo-btn-sm qo-btn-danger-soft" data-action="editor-disable-device" data-device-id="${escapeHtml(draft.deviceId)}" ${this._saving ? "disabled" : ""}>
                ${icon("ban", "qo-ic qo-ic-sm")}${escapeHtml(t.disableDeviceBtn)}
              </button>
            </div>
            <div class="qo-footer-right">
              <button type="button" class="qo-btn" data-action="save-close" ${this._saving ? "disabled" : ""}>
                ${icon("check")}${escapeHtml(this._saving ? t.saving : t.save)}
              </button>
              <button type="button" class="qo-btn qo-btn-primary" data-action="save-next" ${this._saving ? "disabled" : ""}>
                ${icon("arrowRight")}${escapeHtml(t.saveNext)}
              </button>
              ${
                hasNextLight
                  ? `<button type="button" class="qo-btn qo-btn-ghost" data-action="skip-flash-next" ${this._saving ? "disabled" : ""}>
                      ${icon("skip")}${escapeHtml(t.skipFlashNext)}
                    </button>
                    <button type="button" class="qo-btn qo-btn-warn" data-action="save-flash-next" ${this._saving ? "disabled" : ""}>
                      ${icon("bolt")}${escapeHtml(t.saveFlashNext)}
                    </button>`
                  : ""
              }
            </div>
          </div>
        </div>
      </div>`;
  }

  _renderAiModalHtml() {
    const m = this._aiModal;
    if (!m) return "";
    const t = this._t;
    const selectedCount = m.diffs.filter((d) => d.checked).length;
    const hasExternalAgent = m.agents.some((a) => !a.isBuiltIn);

    return `
      <div class="qo-backdrop">
        <div class="qo-sheet qo-sheet-md" role="dialog" aria-modal="true">
          <div class="qo-sheet-header">
            <h3 class="qo-sheet-title">${icon("sparkles")}${escapeHtml(t.aiModalTitle)}</h3>
            <button class="qo-btn qo-btn-ghost qo-btn-icon" data-action="close-ai-modal" aria-label="${escapeHtml(t.ariaClose)}">${icon("close")}</button>
          </div>
          <div class="qo-sheet-body">
            <div class="qo-field">
              <label class="qo-label">${icon("sparkles", "qo-ic qo-ic-sm")}${escapeHtml(t.aiAgentLabel)}</label>
              <div class="qo-field-row">
                <select class="qo-select" style="max-width:none;flex:1" data-field="ai-agent-select">
                  ${m.agents
                    .map(
                      (a) =>
                        `<option value="${escapeHtml(a.id)}" ${m.selectedAgentId === a.id ? "selected" : ""}>${escapeHtml(a.name)}${a.isBuiltIn ? ` (${t.aiAgentBuiltInTag})` : ""}</option>`
                    )
                    .join("")}
                </select>
                <button type="button" class="qo-btn qo-btn-ai" data-action="ai-run" ${m.loading ? "disabled" : ""}>
                  ${icon("sparkles")}${escapeHtml(m.loading ? t.aiLoading : t.aiSuggestBtn)}
                </button>
              </div>
              ${!hasExternalAgent ? `<div class="qo-callout">${escapeHtml(t.aiNoAgentHint)}</div>` : ""}
            </div>

            ${m.error ? `<div class="qo-callout" style="background:var(--qo-error-soft);color:var(--qo-error);">${escapeHtml(m.error)}</div>` : ""}

            ${
              m.loading
                ? `<div class="qo-empty">${escapeHtml(t.aiLoading)}</div>`
                : m.hasRun && m.diffs.length === 0 && !m.error
                ? `<div class="qo-empty">${escapeHtml(t.aiNoChanges)}</div>`
                : m.diffs
                    .map(
                      (d, idx) => `
                      <div class="qo-diff-card">
                        <div class="qo-diff-head">
                          <div style="display:flex;align-items:center;gap:8px;">
                            <button type="button" class="qo-check-btn ${d.checked ? "checked" : ""}" data-action="ai-toggle-diff" data-idx="${idx}">${icon("check")}</button>
                            <strong>${escapeHtml(d.currentName)}</strong>
                          </div>
                          ${d.suggestion.reason ? `<span class="qo-hint">${escapeHtml(d.suggestion.reason)}</span>` : ""}
                        </div>
                        ${d.changes.map((ch) => this._renderDiffRowHtml(ch)).join("")}
                      </div>`
                    )
                    .join("")
            }
          </div>
          <div class="qo-sheet-footer">
            <button class="qo-btn qo-btn-ghost" data-action="close-ai-modal">${escapeHtml(t.cancel)}</button>
            <button class="qo-btn qo-btn-primary" data-action="ai-apply" ${selectedCount === 0 ? "disabled" : ""}>
              ${icon("check")}${escapeHtml(t.aiApplySelected(selectedCount))}
            </button>
          </div>
        </div>
      </div>`;
  }

  _renderAuditModalHtml() {
    if (!this._auditModal) return "";
    const t = this._t;
    const lang = this._lang === "en" ? "en" : "zh";
    const sevTable = SEVERITY_META[lang];
    const res = this._auditResult;
    const ruleMeta = {
      unprotected_relay: { title: t.auditRuleUnprotectedRelay, desc: t.auditRuleUnprotectedRelayDesc },
      risky_assist: { title: t.auditRuleAssist, desc: t.auditRuleAssistDesc },
      area_mismatch: { title: t.auditRuleAreaMismatch, desc: t.auditRuleAreaMismatchDesc },
      unhidden_identify: { title: t.auditRuleIdentify, desc: t.auditRuleIdentifyDesc },
      redundant_name: { title: t.auditRuleRedundant, desc: t.auditRuleRedundantDesc },
      duplicate_name: { title: t.auditRuleDuplicate, desc: t.auditRuleDuplicateDesc },
      low_battery: { title: t.auditRuleLowBattery, desc: t.auditRuleLowBatteryDesc },
      offline: { title: t.auditRuleOffline, desc: t.auditRuleOfflineDesc },
    };

    return `
      <div class="qo-backdrop">
        <div class="qo-sheet qo-sheet-md" role="dialog" aria-modal="true">
          <div class="qo-sheet-header">
            <div>
              <h3 class="qo-sheet-title">${icon("health")}${escapeHtml(t.auditTitle)}</h3>
              <div class="qo-sheet-sub">${escapeHtml(res.totalCount > 0 ? t.auditSummary(res.totalCount) : t.auditClean)}</div>
            </div>
            <button class="qo-btn qo-btn-ghost qo-btn-icon" data-action="close-audit" aria-label="${escapeHtml(t.ariaClose)}">${icon("close")}</button>
          </div>
          <div class="qo-sheet-body">
            ${
              res.categories.length === 0
                ? `<div class="qo-empty">${escapeHtml(t.auditClean)}</div>`
                : res.categories
                    .map((cat) => {
                      const meta = ruleMeta[cat.id] || { title: cat.id, desc: "" };
                      const sev = sevTable[cat.severity] || { label: cat.severity, iconName: "info" };
                      return `
                        <div class="qo-audit-card">
                          <div class="qo-audit-head">
                            <div>
                              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                                <span class="qo-sev-pill ${cat.severity}">${icon(sev.iconName, "qo-ic qo-ic-sm")}<span>${escapeHtml(sev.label)}</span></span>
                                <strong>${escapeHtml(meta.title)} (${cat.items.length})</strong>
                              </div>
                              <div class="qo-hint" style="margin-top:4px;">${escapeHtml(meta.desc)}</div>
                            </div>
                            ${
                              cat.autoFixable
                                ? `<button type="button" class="qo-btn qo-btn-primary qo-btn-sm" data-action="audit-fix" data-cat-id="${escapeHtml(cat.id)}">${icon("wrench")}${escapeHtml(t.auditFixBtn(cat.items.length))}</button>`
                                : ""
                            }
                          </div>
                          <div class="qo-audit-items">
                            ${cat.items
                              .slice(0, 14)
                              .map((it) => {
                                const label =
                                  cat.id === "area_mismatch" && it.areaName
                                    ? t.auditAreaMismatchChip(it.deviceName, it.areaName)
                                    : `${it.deviceName}${typeof it.battery === "number" ? ` (${it.battery}%)` : ""}`;
                                return `<button type="button" class="qo-audit-chip" data-action="audit-open-device" data-device-id="${escapeHtml(it.deviceId)}">${escapeHtml(label)}</button>`;
                              })
                              .join("")}
                          </div>
                        </div>`;
                    })
                    .join("")
            }
          </div>
          <div class="qo-sheet-footer">
            <button class="qo-btn qo-btn-ghost" data-action="close-audit">${escapeHtml(t.close)}</button>
          </div>
        </div>
      </div>`;
  }

  _renderManageModalHtml() {
    if (!this._manageModal) return "";
    const t = this._t;
    const tab = this._manageModal.tab;
    return `
      <div class="qo-backdrop">
        <div class="qo-sheet qo-sheet-md" role="dialog" aria-modal="true">
          <div class="qo-sheet-header">
            <h3 class="qo-sheet-title">${icon("room")}${escapeHtml(t.manageTitle)}</h3>
            <button class="qo-btn qo-btn-ghost qo-btn-icon" data-action="close-manage" aria-label="${escapeHtml(t.ariaClose)}">${icon("close")}</button>
          </div>
          <div class="qo-sheet-body">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
              <div class="qo-tabs">
                <button class="qo-tab ${tab === "areas" ? "active" : ""}" data-action="set-manage-tab" data-tab="areas">${icon("room", "qo-ic qo-ic-sm")}${escapeHtml(t.manageAreasTab)} (${this._areas.length})</button>
                <button class="qo-tab ${tab === "labels" ? "active" : ""}" data-action="set-manage-tab" data-tab="labels">${icon("tag", "qo-ic qo-ic-sm")}${escapeHtml(t.manageLabelsTab)} (${this._labels.length})</button>
              </div>
              <button class="qo-btn qo-btn-primary qo-btn-sm" data-action="${tab === "areas" ? "open-area-modal" : "open-label-modal"}">
                ${icon("plus")}${escapeHtml(tab === "areas" ? t.newArea : t.newLabel)}
              </button>
            </div>

            ${
              tab === "areas"
                ? this._areas
                    .map((a) => {
                      const fl = a.floor_id ? this._getFloorById(a.floor_id) : null;
                      const cnt = this._devices.filter((d) => d.area_id === a.area_id).length;
                      return `
                        <div class="qo-manage-row">
                          <div style="display:flex;align-items:center;gap:10px;">
                            <span style="color:var(--qo-primary);display:inline-flex;">${icon("room")}</span>
                            <div>
                              <strong>${escapeHtml(a.name)}</strong>
                              <div class="qo-manage-meta">${escapeHtml([fl?.name, t.manageDeviceCount(cnt), (a.aliases || []).join("、")].filter(Boolean).join(" · "))}</div>
                            </div>
                          </div>
                          <div class="qo-card-quick">
                            <button class="qo-btn qo-btn-sm" data-action="edit-area" data-area-id="${escapeHtml(a.area_id)}" title="${escapeHtml(t.editAreaTitle)}">${icon("edit")}</button>
                            <button class="qo-btn qo-btn-sm qo-btn-danger-soft" data-action="delete-area" data-area-id="${escapeHtml(a.area_id)}" title="${escapeHtml(t.deleteBtn)}">${icon("trash")}</button>
                          </div>
                        </div>`;
                    })
                    .join("")
                : this._labels
                    .map((l) => {
                      const col = resolveColor(l.color);
                      return `
                        <div class="qo-manage-row">
                          <div style="display:flex;align-items:center;gap:10px;">
                            <span class="qo-tag-dot" style="width:12px;height:12px;background:${col}"></span>
                            <div>
                              <strong>${escapeHtml(l.name)}</strong>
                              <div class="qo-manage-meta">${escapeHtml([l.label_id, l.description].filter(Boolean).join(" · "))}</div>
                            </div>
                          </div>
                          <div class="qo-card-quick">
                            <button class="qo-btn qo-btn-sm" data-action="edit-label" data-label-id="${escapeHtml(l.label_id)}" title="${escapeHtml(t.editLabelTitle)}">${icon("edit")}</button>
                            <button class="qo-btn qo-btn-sm qo-btn-danger-soft" data-action="delete-label" data-label-id="${escapeHtml(l.label_id)}" title="${escapeHtml(t.deleteBtn)}">${icon("trash")}</button>
                          </div>
                        </div>`;
                    })
                    .join("")
            }
          </div>
          <div class="qo-sheet-footer">
            <button class="qo-btn qo-btn-ghost" data-action="close-manage">${escapeHtml(t.close)}</button>
          </div>
        </div>
      </div>`;
  }

  _renderBatchRenamePreviewHtml() {
    const t = this._t;
    const plan = this._computeBatchRenamePlan();
    if (plan.length === 0) return "";
    const showIds = Boolean(this._batchModal?.updateEntityIds);
    return `
      <div class="qo-field">
        <label class="qo-label">${escapeHtml(t.batchRenamePreviewTitle(plan.length))}</label>
        <div class="qo-rename-preview">
          ${plan
            .map(
              (item) => `
              <div class="qo-rename-row">
                <div><span style="color:var(--qo-muted);">${escapeHtml(item.oldName || item.deviceId)}</span> → <strong>${escapeHtml(item.newName)}</strong></div>
                ${
                  showIds && item.entityRenames.length > 0
                    ? `<div class="qo-rename-sub">${escapeHtml(
                        item.entityRenames
                          .slice(0, 2)
                          .map((r) => `${r.origEntityId} → ${r.newEntityId}`)
                          .join(" · ")
                      )}${item.entityRenames.length > 2 ? ` (+${item.entityRenames.length - 2})` : ""}</div>`
                    : ""
                }
              </div>`
            )
            .join("")}
        </div>
      </div>`;
  }

  _renderBatchRenamePreviewOnly() {
    if (!this.shadowRoot || this._batchModal?.kind !== "rename") return;
    const slot = this.shadowRoot.querySelector("#qo-batch-rename-preview");
    if (slot) slot.innerHTML = this._renderBatchRenamePreviewHtml();
    const applyBtn = this.shadowRoot.querySelector('[data-action="batch-submit-rename"]');
    if (applyBtn) applyBtn.disabled = !this._batchModal.template.trim();
  }

  _renderBatchModalHtml() {
    const m = this._batchModal;
    if (!m) return "";
    const t = this._t;
    const n = this._selectedIds.size;

    if (m.kind === "area") {
      return `
        <div class="qo-backdrop">
          <div class="qo-sheet qo-sheet-sm" role="dialog" aria-modal="true">
            <div class="qo-sheet-header">
              <h3 class="qo-sheet-title">${icon("room")}${escapeHtml(t.batchModalAreaTitle(n))}</h3>
              <button class="qo-btn qo-btn-ghost qo-btn-icon" data-action="close-batch-modal" aria-label="${escapeHtml(t.ariaClose)}">${icon("close")}</button>
            </div>
            <div class="qo-sheet-body">
              <div class="qo-area-grid">
                <button type="button" class="qo-area-pill ${m.areaId === "" ? "selected" : ""}" data-action="batch-pick-area" data-area-id="">${escapeHtml(t.unassignedArea)}</button>
                ${this._areas
                  .map(
                    (a) =>
                      `<button type="button" class="qo-area-pill ${m.areaId === a.area_id ? "selected" : ""}" data-action="batch-pick-area" data-area-id="${escapeHtml(a.area_id)}">${escapeHtml(a.name)}</button>`
                  )
                  .join("")}
              </div>
            </div>
            <div class="qo-sheet-footer">
              <button class="qo-btn qo-btn-ghost" data-action="close-batch-modal">${escapeHtml(t.cancel)}</button>
              <button class="qo-btn qo-btn-primary" data-action="batch-submit-area">${icon("check")}${escapeHtml(t.batchApplyBtn)}</button>
            </div>
          </div>
        </div>`;
    }

    if (m.kind === "rename") {
      return `
        <div class="qo-backdrop">
          <div class="qo-sheet qo-sheet-md" role="dialog" aria-modal="true">
            <div class="qo-sheet-header">
              <h3 class="qo-sheet-title">${icon("rename")}${escapeHtml(t.batchModalRenameTitle(n))}</h3>
              <button class="qo-btn qo-btn-ghost qo-btn-icon" data-action="close-batch-modal" aria-label="${escapeHtml(t.ariaClose)}">${icon("close")}</button>
            </div>
            <div class="qo-sheet-body">
              <div class="qo-entity-grid">
                <div class="qo-field">
                  <label class="qo-label">${icon("edit", "qo-ic qo-ic-sm")}${escapeHtml(t.batchRenameTemplateLabel)}</label>
                  <input class="qo-input" type="text" data-field="batch-rename-template"
                    value="${escapeHtml(m.template)}" placeholder="${escapeHtml(t.batchRenameTemplatePlaceholder)}" />
                </div>
                <div class="qo-field" style="max-width:140px;">
                  <label class="qo-label">${icon("hash", "qo-ic qo-ic-sm")}${escapeHtml(t.batchRenameStartLabel)}</label>
                  <input class="qo-input" type="number" min="1" step="1" data-field="batch-rename-start"
                    value="${escapeHtml(m.startNum)}" />
                </div>
              </div>
              ${this._renderToggleSwitch({
                field: "batch-rename-update-ids",
                checked: Boolean(m.updateEntityIds),
                label: escapeHtml(t.batchRenameUpdateIds),
                iconOn: "sparkles",
                iconOff: "lock",
                showStateBadge: true,
              })}
              <div id="qo-batch-rename-preview">${this._renderBatchRenamePreviewHtml()}</div>
            </div>
            <div class="qo-sheet-footer">
              <button class="qo-btn qo-btn-ghost" data-action="close-batch-modal">${escapeHtml(t.cancel)}</button>
              <button class="qo-btn qo-btn-primary" data-action="batch-submit-rename" ${!m.template.trim() ? "disabled" : ""}>${icon("check")}${escapeHtml(t.batchApplyBtn)}</button>
            </div>
          </div>
        </div>`;
    }

    const labelTarget = m.target || "entity";
    return `
      <div class="qo-backdrop">
        <div class="qo-sheet qo-sheet-sm" role="dialog" aria-modal="true">
          <div class="qo-sheet-header">
            <h3 class="qo-sheet-title">${icon("tag")}${escapeHtml(t.batchModalLabelTitle(n))}</h3>
            <button class="qo-btn qo-btn-ghost qo-btn-icon" data-action="close-batch-modal" aria-label="${escapeHtml(t.ariaClose)}">${icon("close")}</button>
          </div>
          <div class="qo-sheet-body">
            <div class="qo-field">
              <label class="qo-label">${escapeHtml(t.batchLabelTargetLabel)}</label>
              <div class="qo-pill-bar">
                <button type="button" class="qo-filter-pill ${labelTarget === "entity" ? "active" : ""}" data-action="batch-set-label-target" data-target="entity">${escapeHtml(t.batchLabelTargetEntity)}</button>
                <button type="button" class="qo-filter-pill ${labelTarget === "device" ? "active" : ""}" data-action="batch-set-label-target" data-target="device">${escapeHtml(t.batchLabelTargetDevice)}</button>
              </div>
            </div>
            <div class="qo-tabs">
              <button class="qo-tab ${m.mode === "add" ? "active" : ""}" data-action="batch-set-label-mode" data-mode="add">${icon("plus", "qo-ic qo-ic-sm")}${escapeHtml(t.batchLabelModeAdd)}</button>
              <button class="qo-tab ${m.mode === "remove" ? "active" : ""}" data-action="batch-set-label-mode" data-mode="remove">${icon("trash", "qo-ic qo-ic-sm")}${escapeHtml(t.batchLabelModeRemove)}</button>
            </div>
            <div class="qo-tags-row">${this._renderLabelChips(m.labels, "batch-toggle-label")}</div>
          </div>
          <div class="qo-sheet-footer">
            <button class="qo-btn qo-btn-ghost" data-action="close-batch-modal">${escapeHtml(t.cancel)}</button>
            <button class="qo-btn qo-btn-primary" data-action="batch-submit-label" ${m.labels.size === 0 ? "disabled" : ""}>${icon("check")}${escapeHtml(t.batchApplyBtn)}</button>
          </div>
        </div>
      </div>`;
  }

  _getAreaSensorCandidates(deviceClass, areaId) {
    const states = this._hass?.states || {};
    const deviceById = new Map(this._devices.map((d) => [d.id, d]));
    const list = [];
    for (const e of this._entities) {
      if (e.disabled_by || getDomain(e.entity_id) !== "sensor") continue;
      const st = states[e.entity_id];
      const dc = e.device_class || e.original_device_class || st?.attributes?.device_class || "";
      if (dc !== deviceClass) continue;
      const dev = e.device_id ? deviceById.get(e.device_id) : null;
      const entAreaId = e.area_id || dev?.area_id || "";
      const inArea = Boolean(areaId && entAreaId === areaId);
      const label =
        st?.attributes?.friendly_name ||
        e.name ||
        (dev ? `${dev.name_by_user || dev.name} ${e.original_name || ""}`.trim() : e.entity_id);
      list.push({ entity_id: e.entity_id, label, inArea });
    }
    return list.sort((a, b) => {
      if (a.inArea !== b.inArea) return a.inArea ? -1 : 1;
      return a.label.localeCompare(b.label);
    });
  }

  _renderAreaModalHtml() {
    if (!this._areaModal) return "";
    const t = this._t;
    const isEdit = Boolean(this._areaModal.editAreaId);
    const tempSensors = this._getAreaSensorCandidates("temperature", this._areaModal.editAreaId);
    const humSensors = this._getAreaSensorCandidates("humidity", this._areaModal.editAreaId);
    return `
      <div class="qo-backdrop">
        <div class="qo-sheet qo-sheet-sm" role="dialog" aria-modal="true">
          <div class="qo-sheet-header">
            <h3 class="qo-sheet-title">${icon("room")}${escapeHtml(isEdit ? t.editAreaTitle : t.createAreaTitle)}</h3>
            <button class="qo-btn qo-btn-ghost qo-btn-icon" data-action="close-area-modal" aria-label="${escapeHtml(t.ariaClose)}">${icon("close")}</button>
          </div>
          <div class="qo-sheet-body">
            <div class="qo-field">
              <label class="qo-label">${icon("edit", "qo-ic qo-ic-sm")}${escapeHtml(t.areaNameLabel)}</label>
              <input class="qo-input" type="text" data-field="area-name" value="${escapeHtml(this._areaModal.name)}" placeholder="${escapeHtml(t.areaNamePlaceholder)}" />
            </div>
            ${
              this._floors.length > 0
                ? `<div class="qo-field">
                    <label class="qo-label">${icon("floor", "qo-ic qo-ic-sm")}${escapeHtml(t.floorLabel)}</label>
                    <select class="qo-select" style="max-width:none;" data-field="area-floor">
                      <option value="">${escapeHtml(t.noFloor)}</option>
                      ${this._floors
                        .map(
                          (f) =>
                            `<option value="${escapeHtml(f.floor_id)}" ${this._areaModal.floorId === f.floor_id ? "selected" : ""}>${escapeHtml(f.name)}</option>`
                        )
                        .join("")}
                    </select>
                  </div>`
                : ""
            }
            <div class="qo-field">
              <label class="qo-label">${escapeHtml(t.areaIconLabel)}</label>
              <input class="qo-input" type="text" data-field="area-icon" value="${escapeHtml(this._areaModal.icon)}" placeholder="${escapeHtml(t.areaIconPlaceholder)}" />
            </div>
            <div class="qo-field">
              <label class="qo-label">${icon("message", "qo-ic qo-ic-sm")}${escapeHtml(t.areaAliasesLabel)}</label>
              <input class="qo-input" type="text" data-field="area-aliases" value="${escapeHtml(this._areaModal.aliases)}" placeholder="${escapeHtml(t.areaAliasesPlaceholder)}" />
            </div>
            ${
              tempSensors.length > 0
                ? `<div class="qo-field">
                    <label class="qo-label">${icon("catClimate", "qo-ic qo-ic-sm")}${escapeHtml(t.areaTempSensorLabel)}</label>
                    <select class="qo-select" style="max-width:none;" data-field="area-temp-sensor">
                      <option value="">${escapeHtml(t.noSensorOption)}</option>
                      ${tempSensors
                        .map(
                          (s) =>
                            `<option value="${escapeHtml(s.entity_id)}" ${this._areaModal.temperatureEntityId === s.entity_id ? "selected" : ""}>${s.inArea ? "★ " : ""}${escapeHtml(s.label)} (${escapeHtml(s.entity_id)})</option>`
                        )
                        .join("")}
                    </select>
                  </div>`
                : ""
            }
            ${
              humSensors.length > 0
                ? `<div class="qo-field">
                    <label class="qo-label">${icon("catSensor", "qo-ic qo-ic-sm")}${escapeHtml(t.areaHumSensorLabel)}</label>
                    <select class="qo-select" style="max-width:none;" data-field="area-hum-sensor">
                      <option value="">${escapeHtml(t.noSensorOption)}</option>
                      ${humSensors
                        .map(
                          (s) =>
                            `<option value="${escapeHtml(s.entity_id)}" ${this._areaModal.humidityEntityId === s.entity_id ? "selected" : ""}>${s.inArea ? "★ " : ""}${escapeHtml(s.label)} (${escapeHtml(s.entity_id)})</option>`
                        )
                        .join("")}
                    </select>
                  </div>`
                : ""
            }
            ${
              this._labels.length > 0
                ? `<div class="qo-field">
                    <label class="qo-label">${icon("tag", "qo-ic qo-ic-sm")}${escapeHtml(t.areaLabelsLabel)}</label>
                    <div class="qo-tags-row">${this._renderLabelChips(this._areaModal.labels, "toggle-area-modal-label")}</div>
                  </div>`
                : ""
            }
          </div>
          <div class="qo-sheet-footer">
            <button class="qo-btn qo-btn-ghost" data-action="close-area-modal">${escapeHtml(t.cancel)}</button>
            <button class="qo-btn qo-btn-primary" data-action="submit-area">${icon("check")}${escapeHtml(isEdit ? t.updateBtn : t.createBtn)}</button>
          </div>
        </div>
      </div>`;
  }

  _renderLabelModalHtml() {
    if (!this._labelModal) return "";
    const t = this._t;
    const lang = this._lang === "en" ? "en" : "zh";
    const colorNames = COLOR_NAMES[lang];
    const isEdit = Boolean(this._labelModal.editLabelId);
    return `
      <div class="qo-backdrop">
        <div class="qo-sheet qo-sheet-sm" role="dialog" aria-modal="true">
          <div class="qo-sheet-header">
            <h3 class="qo-sheet-title">${icon("tag")}${escapeHtml(isEdit ? t.editLabelTitle : t.createLabelTitle)}</h3>
            <button class="qo-btn qo-btn-ghost qo-btn-icon" data-action="close-label-modal" aria-label="${escapeHtml(t.ariaClose)}">${icon("close")}</button>
          </div>
          <div class="qo-sheet-body">
            <div class="qo-field">
              <label class="qo-label">${icon("edit", "qo-ic qo-ic-sm")}${escapeHtml(t.labelNameLabel)}</label>
              <input class="qo-input" type="text" data-field="label-name" value="${escapeHtml(this._labelModal.name)}" placeholder="${escapeHtml(t.labelNamePlaceholder)}" />
            </div>
            <div class="qo-field">
              <label class="qo-label">${escapeHtml(t.labelColorLabel)}</label>
              <div class="qo-color-swatches">
                ${LABEL_COLOR_CHOICES.map((c) => {
                  const hex = resolveColor(c);
                  return `<button type="button" class="qo-swatch ${this._labelModal.color === c ? "selected" : ""}" style="background:${hex}" data-action="pick-label-color" data-color="${escapeHtml(c)}" title="${escapeHtml(colorNames[c] || c)}"></button>`;
                }).join("")}
              </div>
            </div>
            <div class="qo-field">
              <label class="qo-label">${escapeHtml(t.labelIconLabel)}</label>
              <input class="qo-input" type="text" data-field="label-icon" value="${escapeHtml(this._labelModal.icon)}" placeholder="${escapeHtml(t.labelIconPlaceholder)}" />
            </div>
            <div class="qo-field">
              <label class="qo-label">${escapeHtml(t.labelDescLabel)}</label>
              <input class="qo-input" type="text" data-field="label-desc" value="${escapeHtml(this._labelModal.description)}" placeholder="${escapeHtml(t.labelDescPlaceholder)}" />
            </div>
          </div>
          <div class="qo-sheet-footer">
            <button class="qo-btn qo-btn-ghost" data-action="close-label-modal">${escapeHtml(t.cancel)}</button>
            <button class="qo-btn qo-btn-primary" data-action="submit-label">${icon("check")}${escapeHtml(isEdit ? t.updateBtn : t.createBtn)}</button>
          </div>
        </div>
      </div>`;
  }

  _renderYamlModalHtml() {
    if (!this._yamlModal) return "";
    const t = this._t;
    const { tab, scope, importText, parsedDiff, parseError } = this._yamlModal;
    const yamlText = tab === "export" ? this._generateDevicesYaml(scope) : "";
    const selectedDiffCount = parsedDiff ? parsedDiff.diffs.filter((d) => d.checked).length : 0;

    return `
      <div class="qo-backdrop">
        <div class="qo-sheet" role="dialog" aria-modal="true">
          <div class="qo-sheet-header">
            <h3 class="qo-sheet-title">${icon("fileCode")}${escapeHtml(t.exportTitle)}</h3>
            <button class="qo-btn qo-btn-ghost qo-btn-icon" data-action="close-yaml" aria-label="${escapeHtml(t.ariaClose)}">${icon("close")}</button>
          </div>
          <div class="qo-sheet-body">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
              <div class="qo-tabs">
                <button class="qo-tab ${tab === "export" ? "active" : ""}" data-action="set-yaml-tab" data-tab="export">${icon("download")}${escapeHtml(t.exportYaml)}</button>
                <button class="qo-tab ${tab === "import" ? "active" : ""}" data-action="set-yaml-tab" data-tab="import">${icon("upload")}${escapeHtml(t.importYaml)}</button>
              </div>
              ${
                tab === "export"
                  ? `<div class="qo-tabs">
                      <button class="qo-tab ${scope === "visible" ? "active" : ""}" data-action="set-export-scope" data-scope="visible">${escapeHtml(t.exportScopeAll)}</button>
                      <button class="qo-tab ${scope === "done" ? "active" : ""}" data-action="set-export-scope" data-scope="done">${escapeHtml(t.exportScopeDone)}</button>
                    </div>`
                  : `<div class="qo-card-quick">
                      <input type="file" accept=".yaml,.yml,.txt" style="display:none;" data-field="yaml-file-input" />
                      <button class="qo-btn qo-btn-sm" data-action="trigger-yaml-upload">${icon("upload")}${escapeHtml(t.importUploadBtn)}</button>
                      <button class="qo-btn qo-btn-primary qo-btn-sm" data-action="parse-yaml-import">${icon("search")}${escapeHtml(t.importParseBtn)}</button>
                    </div>`
              }
            </div>

            ${
              tab === "export"
                ? `<pre class="qo-pre">${escapeHtml(yamlText)}</pre>`
                : `
                  <textarea class="qo-textarea" data-field="yaml-import-text" placeholder="${escapeHtml(t.importPastePlaceholder)}">${escapeHtml(importText)}</textarea>
                  ${parseError ? `<div class="qo-callout" style="background:var(--qo-error-soft);color:var(--qo-error);">${escapeHtml(parseError)}</div>` : ""}
                  ${
                    parsedDiff
                      ? `
                        ${parsedDiff.unmatched.length > 0 ? `<div class="qo-hint">${escapeHtml(t.importUnmatched(parsedDiff.unmatched.length))}</div>` : ""}
                        ${
                          parsedDiff.diffs.length === 0
                            ? `<div class="qo-empty">${escapeHtml(t.importNoDiff)}</div>`
                            : parsedDiff.diffs
                                .map(
                                  (item, idx) => `
                                  <div class="qo-diff-card">
                                    <div class="qo-diff-head">
                                      <div style="display:flex;align-items:center;gap:8px;">
                                        <button type="button" class="qo-check-btn ${item.checked ? "checked" : ""}" data-action="yaml-toggle-diff" data-idx="${idx}">${icon("check")}</button>
                                        <strong>${escapeHtml(item.currentName)}</strong>
                                      </div>
                                      <span class="qo-hint">${escapeHtml(t.importDiffCount(item.changes.length))}</span>
                                    </div>
                                    ${item.changes.map((ch) => this._renderDiffRowHtml(ch)).join("")}
                                    ${
                                      item.hasEntityIdRename
                                        ? `<div class="qo-diff-warn">
                                            <span>${escapeHtml(t.importEntityIdWarn)}</span>
                                            <button type="button" class="qo-btn qo-btn-sm ${item.allowEntityIdRename ? "qo-btn-warn" : ""}" data-action="yaml-toggle-rename" data-idx="${idx}">
                                              ${item.allowEntityIdRename ? icon("unlock") : icon("lock")}${escapeHtml(item.allowEntityIdRename ? t.importAllowEntityId : t.importLockEntityId)}
                                            </button>
                                          </div>`
                                        : ""
                                    }
                                  </div>`
                                )
                                .join("")
                        }
                      `
                      : ""
                  }
                `
            }
          </div>
          <div class="qo-sheet-footer">
            <button class="qo-btn qo-btn-ghost" data-action="close-yaml">${escapeHtml(t.cancel)}</button>
            <div class="qo-footer-right">
              ${
                tab === "export"
                  ? `<button class="qo-btn" data-action="copy-yaml">${icon("copy")}${escapeHtml(t.copyYaml)}</button>
                     <button class="qo-btn qo-btn-primary" data-action="download-yaml">${icon("download")}${escapeHtml(t.downloadYaml)}</button>`
                  : `<button class="qo-btn qo-btn-primary" data-action="apply-yaml-import" ${selectedDiffCount === 0 ? "disabled" : ""}>${icon("check")}${escapeHtml(t.importApplyBtn(selectedDiffCount))}</button>`
              }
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
            <h3 class="qo-sheet-title">${icon(c.danger ? "warn" : "info")}${escapeHtml(c.title)}</h3>
          </div>
          <div class="qo-sheet-body" style="white-space:pre-line;font-size:14px;line-height:1.6;">
            <div>${escapeHtml(c.body)}</div>
            ${
              c.skipCheckboxLabel
                ? `<label class="qo-confirm-check">
                    <input type="checkbox" data-field="confirm-skip-check" ${c.skipChecked ? "checked" : ""} />
                    <span>${escapeHtml(c.skipCheckboxLabel)}</span>
                  </label>`
                : ""
            }
          </div>
          <div class="qo-sheet-footer">
            <button class="qo-btn qo-btn-ghost" data-action="confirm-cancel">${escapeHtml(this._t.cancel)}</button>
            <button class="qo-btn ${c.danger ? "qo-btn-danger" : "qo-btn-primary"}" data-action="confirm-ok">${icon("check")}${escapeHtml(c.okLabel)}</button>
          </div>
        </div>
      </div>`;
  }

  _renderBatchDockHtml() {
    const n = this._selectedIds.size;
    if (n === 0) return "";
    const t = this._t;
    return `
      <div class="qo-batch-dock">
        <span class="qo-batch-count">${icon("checkSquare")}${escapeHtml(t.batchSelectedCount(n))}</span>
        <div class="qo-batch-actions">
          <button class="qo-btn qo-btn-sm qo-btn-tonal" data-action="batch-open-area">${icon("room")}${escapeHtml(t.batchAreaBtn)}</button>
          <button class="qo-btn qo-btn-sm qo-btn-tonal" data-action="batch-open-label">${icon("tag")}${escapeHtml(t.batchLabelBtn)}</button>
          <button class="qo-btn qo-btn-sm qo-btn-tonal" data-action="batch-open-rename">${icon("rename")}${escapeHtml(t.batchRenameBtn)}</button>
          ${
            this._exposeApiSupported
              ? `<button class="qo-btn qo-btn-sm" data-action="batch-assist-on">${icon("mic")}${escapeHtml(t.batchAssistOnBtn)}</button>
                 <button class="qo-btn qo-btn-sm" data-action="batch-assist-off">${icon("micOff")}${escapeHtml(t.batchAssistOffBtn)}</button>`
              : ""
          }
          <button class="qo-btn qo-btn-sm" data-action="batch-hide-identify">${icon("eyeOff")}${escapeHtml(t.batchHideIdentifyBtn)}</button>
          <button class="qo-btn qo-btn-sm qo-btn-ai" data-action="batch-ai-polish">${icon("sparkles")}${escapeHtml(t.batchAiPolishBtn)}</button>
          <button class="qo-btn qo-btn-sm qo-btn-ghost" data-action="clear-selection">${icon("close")}${escapeHtml(t.batchClear)}</button>
        </div>
      </div>`;
  }

  _render() {
    if (!this.shadowRoot) return;

    // Capture scroll state so toggles & edits never jump to top!
    const prevSheetScroll = this.shadowRoot.querySelector(".qo-sheet-body")?.scrollTop || 0;
    const prevWindowScroll = typeof window !== "undefined" ? window.scrollY : 0;

    const t = this._t;
    const scoped = this._getScopedDevices();
    const needsCount = scoped.filter((d) => this._isDeviceNeedsSetup(d)).length;
    const doneCount = scoped.length - needsCount;
    const pct = scoped.length > 0 ? Math.round((doneCount / scoped.length) * 100) : 0;
    const filtered = this._getFilteredDevices();

    const integrationCounts = new Map();
    const integrationLabels = new Map();
    const modelCounts = new Map();
    const hubCounts = new Map();
    const hubLabels = new Map();
    const deviceById = new Map(this._devices.map((d) => [d.id, d]));
    for (const d of scoped) {
      const ik = this._getDeviceIntegrationKey(d);
      integrationCounts.set(ik, (integrationCounts.get(ik) || 0) + 1);
      if (!integrationLabels.has(ik)) integrationLabels.set(ik, this._getDeviceIntegrationLabel(d));
      const mk = (d.model || "").trim() || "__UNKNOWN__";
      modelCounts.set(mk, (modelCounts.get(mk) || 0) + 1);
      if (d.via_device_id && deviceById.has(d.via_device_id)) {
        const hub = deviceById.get(d.via_device_id);
        hubCounts.set(hub.id, (hubCounts.get(hub.id) || 0) + 1);
        if (!hubLabels.has(hub.id)) hubLabels.set(hub.id, hub.name_by_user || hub.name || hub.id);
      }
    }

    const panelTitle = this._panel?.config?.sidebar_title || t.appTitle;
    const showFilterRow = !this._narrow || this._filtersOpen;
    const activeFilterCount =
      (this._integrationFilter ? 1 : 0) +
      (this._hubFilter ? 1 : 0) +
      (this._modelFilter ? 1 : 0) +
      (this._sortBy !== "default" ? 1 : 0) +
      (this._groupBy !== "none" ? 1 : 0) +
      (!this._hideVirtual ? 1 : 0);

    const walkArea = this._walkAreaId && this._walkAreaId !== "__PICK__" ? this._getAreaById(this._walkAreaId) : null;
    const walkAreaDevices = walkArea ? scoped.filter((d) => d.area_id === walkArea.area_id) : [];
    const walkAreaDone = walkAreaDevices.filter((d) => !this._isDeviceNeedsSetup(d)).length;

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="qo-shell">
        <header class="qo-header">
          <div class="qo-header-inner">
            <div class="qo-header-left">
              ${this._narrow ? `<button class="qo-btn qo-btn-ghost qo-btn-icon" data-action="toggle-menu" aria-label="${escapeHtml(t.ariaMenu)}">${icon("menu")}</button>` : ""}
              <span class="qo-brand-icon">${icon("bolt")}</span>
              <h1 class="qo-title">${escapeHtml(panelTitle)}</h1>
            </div>
            <div class="qo-header-actions">
              <button class="qo-btn ${this._walkAreaId ? "qo-btn-tonal" : ""}" data-action="toggle-walk-mode" title="${escapeHtml(t.walkMode)}">
                ${icon("walk")}
                <span>${escapeHtml(walkArea ? t.walkModeActive(walkArea.name) : t.walkMode)}</span>
              </button>
              <button class="qo-btn ${this._liveEnabled ? "qo-btn-live-on" : ""}" data-action="toggle-live" title="${escapeHtml(t.liveListen)}">
                ${this._liveEnabled ? `<span class="qo-pulse"></span>` : icon("radio")}
                ${this._narrow ? "" : `<span>${escapeHtml(this._liveEnabled ? t.liveListening : t.liveListen)}</span>`}
              </button>
              <button class="qo-btn qo-btn-ghost" data-action="open-audit" title="${escapeHtml(t.auditBtn)}">
                ${icon("health")}
                ${this._narrow ? "" : `<span>${escapeHtml(t.auditBtn)}</span>`}
                ${
                  this._auditResult.totalCount > 0
                    ? `<span class="qo-badge-num ${this._auditResult.highCount > 0 ? "danger" : ""}">${this._auditResult.totalCount}</span>`
                    : ""
                }
              </button>
              ${
                this._undo.size > 0
                  ? `<button class="qo-btn qo-btn-tonal" data-action="undo-last" title="${escapeHtml(t.undoBtn)}">
                      ${icon("undo")}${this._narrow ? `<span>${this._undo.size}</span>` : `<span>${escapeHtml(t.undoWithCount(this._undo.size))}</span>`}
                    </button>`
                  : ""
              }
              <button class="qo-btn qo-btn-ghost" data-action="open-manage" title="${escapeHtml(t.manageBtn)}">
                ${icon("room")}${this._narrow ? "" : `<span>${escapeHtml(t.manageBtn)}</span>`}
              </button>
              <button class="qo-btn qo-btn-ghost" data-action="open-yaml" title="${escapeHtml(t.yamlSyncBtn)}">
                ${icon("fileCode")}${this._narrow ? "" : `<span>${escapeHtml(t.yamlSyncBtn)}</span>`}
              </button>
              <button class="qo-btn qo-btn-ghost qo-btn-icon" data-action="refresh" title="${escapeHtml(t.refresh)}">
                ${icon("refresh")}
              </button>
              <button class="qo-btn qo-btn-ghost qo-btn-sm" data-action="toggle-lang">
                ${icon("globe", "qo-ic qo-ic-sm")}<span>${this._lang === "en" ? "中文" : "EN"}</span>
              </button>
            </div>
          </div>
        </header>

        <main class="qo-main">
          ${
            this._activeTests.size > 0
              ? `<div class="qo-banner qo-banner-warn">
                  <span>${escapeHtml(t.activeFlashBanner(this._activeTests.size))}</span>
                  <button class="qo-btn qo-btn-sm qo-btn-warn" data-action="restore-all">${icon("undo")}${escapeHtml(t.restoreAll)}</button>
                </div>`
              : ""
          }

          ${
            this._walkAreaId
              ? `<div class="qo-banner qo-banner-walk">
                  <div class="qo-walk-left">
                    ${icon("walk")}
                    <span>${escapeHtml(
                      walkArea
                        ? t.walkBannerHint(walkArea.name, walkAreaDone, walkAreaDevices.length)
                        : t.walkSelectRoom
                    )}</span>
                  </div>
                  <div class="qo-walk-right">
                    <select class="qo-select qo-select-sm" data-field="walk-area-select">
                      <option value="__PICK__">${escapeHtml(t.walkSelectRoom)}</option>
                      ${this._areas
                        .map(
                          (a) =>
                            `<option value="${escapeHtml(a.area_id)}" ${this._walkAreaId === a.area_id ? "selected" : ""}>${escapeHtml(a.name)}</option>`
                        )
                        .join("")}
                    </select>
                    <button class="qo-btn qo-btn-sm" data-action="open-area-modal">${icon("plus")}${escapeHtml(t.newArea)}</button>
                    <button class="qo-btn qo-btn-ghost qo-btn-sm" data-action="exit-walk-mode">${icon("close")}${escapeHtml(t.walkExit)}</button>
                  </div>
                </div>`
              : ""
          }

          ${
            this._liveEnabled
              ? `<section class="qo-banner qo-banner-live">
                  <div class="qo-live-top">
                    <span>${escapeHtml(t.liveHint)}</span>
                    ${this._liveEvents.length > 0 ? `<button class="qo-btn qo-btn-sm qo-btn-ghost" data-action="clear-live">${icon("trash")}${escapeHtml(t.clearLive)}</button>` : ""}
                  </div>
                  ${this._liveEvents.length > 0 ? `<div class="qo-live-list">${this._renderLiveItemsHtml()}</div>` : ""}
                </section>`
              : ""
          }

          <section class="qo-controls">
            <div class="qo-overview-row">
              <div class="qo-tabs" role="tablist">
                <button class="qo-tab ${this._tab === "needs" ? "active" : ""}" data-action="set-tab" data-tab="needs">
                  ${icon("clock", "qo-ic qo-ic-sm")}${escapeHtml(t.tabNeeds)} <span class="qo-tab-num">${needsCount}</span>
                </button>
                <button class="qo-tab ${this._tab === "done" ? "active" : ""}" data-action="set-tab" data-tab="done">
                  ${icon("checkCircle", "qo-ic qo-ic-sm")}${escapeHtml(t.tabDone)} <span class="qo-tab-num">${doneCount}</span>
                </button>
                <button class="qo-tab ${this._tab === "all" ? "active" : ""}" data-action="set-tab" data-tab="all">
                  ${icon("grid", "qo-ic qo-ic-sm")}${escapeHtml(t.tabAll)} <span class="qo-tab-num">${scoped.length}</span>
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

              <button class="qo-btn ${this._selectMode ? "qo-btn-tonal" : ""}" data-action="toggle-select-mode">
                ${icon("checkSquare")}${escapeHtml(t.batchSelectBtn)}
              </button>

              ${
                this._selectMode
                  ? `<button class="qo-btn qo-btn-ghost qo-btn-sm" data-action="select-all-visible">${icon("checkSquare", "qo-ic qo-ic-sm")}${escapeHtml(t.batchSelectAll)}</button>`
                  : ""
              }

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

                    ${
                      hubCounts.size > 0
                        ? `<select class="qo-select" data-field="hub-filter">
                            <option value="">${escapeHtml(t.allHubs)}</option>
                            ${Array.from(hubCounts.entries())
                              .sort((a, b) => b[1] - a[1])
                              .map(
                                ([hid, cnt]) =>
                                  `<option value="${escapeHtml(hid)}" ${this._hubFilter === hid ? "selected" : ""}>${escapeHtml(hubLabels.get(hid))} (${cnt})</option>`
                              )
                              .join("")}
                          </select>`
                        : ""
                    }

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

                    <select class="qo-select" data-field="sort-by">
                      <option value="default" ${this._sortBy === "default" ? "selected" : ""}>${escapeHtml(t.sortDefault)}</option>
                      <option value="unassigned" ${this._sortBy === "unassigned" ? "selected" : ""}>${escapeHtml(t.sortUnassignedFirst)}</option>
                      <option value="name" ${this._sortBy === "name" ? "selected" : ""}>${escapeHtml(t.sortNameAsc)}</option>
                    </select>

                    <select class="qo-select" data-field="group-by">
                      <option value="none" ${this._groupBy === "none" ? "selected" : ""}>${escapeHtml(t.groupNone)}</option>
                      <option value="room" ${this._groupBy === "room" ? "selected" : ""}>${escapeHtml(t.groupByRoom)}</option>
                      <option value="model" ${this._groupBy === "model" ? "selected" : ""}>${escapeHtml(t.groupByModel)}</option>
                    </select>

                    <div class="qo-filter-extras">
                      ${this._renderToggleSwitch({
                        field: "hide-virtual",
                        checked: this._hideVirtual,
                        label: escapeHtml(t.hideVirtual),
                        muted: true,
                        iconOn: "eyeOff",
                        iconOff: "eye",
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

      ${this._renderBatchDockHtml()}
      ${this._renderEditorModalHtml()}
      ${this._renderAiModalHtml()}
      ${this._renderAuditModalHtml()}
      ${this._renderManageModalHtml()}
      ${this._renderBatchModalHtml()}
      ${this._renderAreaModalHtml()}
      ${this._renderLabelModalHtml()}
      ${this._renderYamlModalHtml()}
      ${this._renderConfirmModalHtml()}
      <div class="qo-toast-wrap"></div>
    `;

    // Restore modal & window scroll positions cleanly
    if (prevSheetScroll > 0) {
      const nextSheet = this.shadowRoot.querySelector(".qo-sheet-body");
      if (nextSheet) nextSheet.scrollTop = prevSheetScroll;
    }
    if (prevWindowScroll > 0 && typeof window !== "undefined" && typeof window.scrollTo === "function") {
      window.scrollTo(0, prevWindowScroll);
    }

    this._renderToasts();
  }
}

if (!customElements.get("quick-onboard-panel")) {
  customElements.define("quick-onboard-panel", QuickOnboardPanel);
}
