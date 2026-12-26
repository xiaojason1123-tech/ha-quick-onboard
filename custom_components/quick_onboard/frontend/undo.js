/**
 * Quick Onboard — Session Undo Manager (up to 20 reversible HA registry transactions).
 * Captures pre-mutation snapshots of devices, entities (including entity_id renames),
 * and Assist exposure flags, then replays inverse WebSocket updates cleanly.
 */

export class UndoManager {
  constructor(maxEntries = 20) {
    this._maxEntries = maxEntries;
    this._stack = [];
  }

  get size() {
    return this._stack.length;
  }

  peek() {
    return this._stack.length > 0 ? this._stack[this._stack.length - 1] : null;
  }

  /**
   * Push a reversible transaction snapshot.
   * entry = {
   *   label: string,
   *   devices: [{ device_id, name_by_user, area_id, labels }],
   *   entities: [{ current_entity_id, restore_entity_id, name, aliases, labels, hidden_by }],
   *   exposes: [{ entity_id, should_expose }]
   * }
   */
  push(entry) {
    if (!entry) return;
    const hasWork =
      (entry.devices?.length || 0) > 0 ||
      (entry.entities?.length || 0) > 0 ||
      (entry.exposes?.length || 0) > 0;
    if (!hasWork) return;

    this._stack.push({
      label: entry.label || "Changes",
      devices: entry.devices || [],
      entities: entry.entities || [],
      exposes: entry.exposes || [],
      ts: Date.now(),
    });
    if (this._stack.length > this._maxEntries) {
      this._stack.shift();
    }
  }

  clear() {
    this._stack = [];
  }

  /**
   * Revert the most recent transaction via Home Assistant WebSocket API.
   * Returns { undone: boolean, label?: string }
   */
  async undoLast(hass, exposeApiSupported = true) {
    if (!hass?.callWS || this._stack.length === 0) return { undone: false };
    const tx = this._stack.pop();

    // 1. Restore device records
    for (const d of tx.devices) {
      const payload = {
        type: "config/device_registry/update",
        device_id: d.device_id,
      };
      if ("name_by_user" in d) payload.name_by_user = d.name_by_user ?? null;
      if ("area_id" in d) payload.area_id = d.area_id ?? null;
      if ("labels" in d) payload.labels = Array.isArray(d.labels) ? d.labels : [];
      if ("disabled_by" in d) payload.disabled_by = d.disabled_by ?? null;
      await hass.callWS(payload);
    }

    // 2. Restore entity records (including reversing any entity_id rename)
    for (const e of tx.entities) {
      const payload = {
        type: "config/entity_registry/update",
        entity_id: e.current_entity_id,
      };
      if ("name" in e) payload.name = e.name;
      if ("labels" in e && Array.isArray(e.labels)) payload.labels = e.labels;
      if ("aliases" in e && Array.isArray(e.aliases)) payload.aliases = e.aliases;
      if ("hidden_by" in e) payload.hidden_by = e.hidden_by;
      if (e.restore_entity_id && e.restore_entity_id !== e.current_entity_id) {
        payload.new_entity_id = e.restore_entity_id;
      }
      await hass.callWS(payload);
    }

    // 3. Restore Assist exposure flags (using restored entity_id)
    if (exposeApiSupported) {
      for (const ex of tx.exposes) {
        try {
          await hass.callWS({
            type: "homeassistant/expose_entity",
            assistants: ["conversation"],
            entity_ids: [ex.entity_id],
            should_expose: Boolean(ex.should_expose),
          });
        } catch (_err) {}
      }
    }

    return { undone: true, label: tx.label };
  }
}
