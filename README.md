# Quick Onboard for Home Assistant

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://github.com/hacs/integration)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

[简体中文文档 (README_zh.md)](README_zh.md)

**Quick Onboard** is a zero-dependency, mobile-first Home Assistant custom integration that registers a native sidebar workbench (`Quick Onboard` / `设备快录`) for **rapidly identifying, organizing, auditing, naming, tagging, managing Assist exposure, and syncing YAML inventories** across dozens or hundreds of smart home devices.

No external Docker containers, no Long-Lived Access Tokens, no `configuration.yaml` edits, no frontend build toolchain, and **zero AI tokens required by default** (with optional on-demand HA Conversation/AI Agent polishing).

---

## Key Features

- **100% Native & Generic**: Reads and writes your live Home Assistant registries (`Floor`, `Area`, `Label`, `Device`, `Entity`, `ConfigEntry`, and `Assist Exposure`) directly over WebSocket. Zero hardcoded rooms, labels, or integrations.
- **Hybrid Intelligence (Zero-Token Local Engine + Opt-in HA AI Polish)**:
  - **Local Smart Pre-fill**: Automatically infers device categories (including Matter wall switches, smart panels, water heaters, and humidifiers), learns per-model naming, spacing (`Spot1` vs `Spot 1`) & label habits (`PatternMemory`), auto-increments room numbers, generates clean collision-free ASCII `entity_id` slugs (with expanded semantic dictionary + Chinese pinyin fallback), suggests spoken aliases and safe Assist defaults (automatically skipping wall-switch relays) — always with 1-tap **Revert**.
  - **Optional On-Demand AI Polish (`✨ AI Suggest` / `✨ Batch AI Polish`)**: Pure-frontend discovery of your existing HA Conversation/LLM Agents (OpenAI, Gemini, Anthropic, Ollama, etc.) via `conversation.process`, enriched with device role, room siblings, and relay safety flags. Every AI suggestion is shown in a **before/after Diff preview** before anything is applied.
- **Room Walk Mode, Batch Workbench, Parent-Hub Filter & Multi-Entity Editor**:
  - **Room Walk Mode & Parent Hub Filter**: Pin your current room in the top bar; filter by parent hub/bridge (`via_device_id`), integration, or model, and sort by setup status, unassigned-first, or name.
  - **Multi-Select Batch Dock**: Batch-assign areas, **entity-level safe batch labels** (defaults to primary controllable entities while auto-skipping Always-On protected relays), **sequential Batch Rename** (`{n}` template + optional collision-free `entity_id` sync), toggle Assist exposure, hide Identify buttons, or run Batch AI Polish.
  - **Layered Focused Editor + Multi-Entity Workbench**: Single-primary devices open in compact mode; complex appliances (>6 entities) unlock domain filter pills, live entity search, and 1-click **Hide Non-Core**; event entities offer 1-tap **Left / Center / Right / Single** key presets; cross-room name prefixes show a 1-click prefix swap bar; stale ghost devices can be disabled in-place (undoable).
- **Rapid Walk-Around Hardware Identification + Matter Wall-Switch Guard**:
  - **Lights**: `[⚡ Flash 3s]` turns on/blinks a light and restores state & brightness, **`[📌 Hold ON]`** pins a light on while you locate it (auto-restores on save, skip, or close), plus **`[⏭ Skip & Flash Next]`** and **`[⚡ Save & Flash Next]`**.
  - **Wall Switches & Matter Panels (D1 / S1)**: Detects `onoff`-only `light.*` relays on Matter switches/panels — replaces blind flashing with confirmed **`[⚠️ Test]`**, **`🛡️ Protect All Relays`** (hide + Assist OFF + Always-On Guard + strip Auto-Off), and live physical-press channel highlighting (including Matter `initial_press` / `multi_press_*` events).
  - **Covers & Identify Buttons**: Covers jog ±15% and restore; Identify buttons trigger non-destructive `button.press` and auto-hide on save.
  - **Live Event Catcher (`📡 Live Catch`)**: Subscribes to `state_changed` — press a wireless button, flip a cube, or trigger a sensor to pin it to the top.
- **9-Point Smart Health Audit, Session Undo & Full Area/Floor/Sensor Management**:
  - **Smart Audit (9 Checks)**: Scans for always-on relay protection conflicts, risky Assist exposures, cross-area name prefix mismatches, unhidden Identify buttons, redundant generic entity names, duplicate device names, low battery (`<20%`), and offline/stale-unknown ghost devices — with **1-click Auto-Fix** for safe rules.
  - **Session Undo (20 steps)**: Every single save, device disable, batch edit/rename, audit fix, or YAML import can be cleanly reverted in 1 click (including reversed `entity_id` renames and re-enabling disabled devices).
  - **Area/Floor/Sensor Management**: Group by Area/Floor or Model; create, edit (including Floor and default Temperature/Humidity sensors), and safely delete Areas & Labels right inside the panel.
- **YAML Bidirectional Sync (Export & Import Diff)**:
  - Export standard `devices.yaml` for Git version control, or paste/upload a `devices.yaml` (supporting both standard exports and `name_zh`/`room_slug` ledgers) to preview field-level Diffs and selectively write back to HA (with `entity_id` renames unchecked by default for safety).

---

## Requirements

- Home Assistant Core **2025.1.0** or newer.
- Administrator account (by default `require_admin` is enabled; configurable in Integration Options).

---

## Installation

### Option 1: HACS (Custom Repository — Recommended)

1. Open **HACS** in Home Assistant.
2. Click the three-dot menu (`⋮`) in the top right → **Custom repositories**.
3. Add repository URL: `https://github.com/xiaojason1123-tech/ha-quick-onboard`
4. Category: **Integration** → click **Add**.
5. Search for **Quick Onboard**, click **Download**, and restart Home Assistant.
6. Go to **Settings → Devices & Services → + Add Integration → Quick Onboard**.

### Option 2: Manual Installation

1. Copy `custom_components/quick_onboard` into your Home Assistant `/config/custom_components/quick_onboard` directory.
2. Restart Home Assistant.
3. Go to **Settings → Devices & Services → + Add Integration → Quick Onboard**.

---

## Configuration Options

After adding the integration, click **Configure** on the Quick Onboard integration card to customize (changes take effect immediately):

- **Sidebar Title** (defaults to `Quick Onboard`, or `设备快录` on Chinese HA instances)
- **Sidebar Icon** (defaults to `mdi:lightning-bolt-circle`)
- **Admin Only** (defaults to `true`)
- **Light Flash Duration** (`1–15` seconds, defaults to `3`)

---

## Local Development & Preview (No HA Required)

Preview and test every feature locally (including simulated Floors, Audit issues, Mock LLM Agent, and Live Catch):

```bash
cd ha-quick-onboard
python3 -m http.server 8181
# Open http://localhost:8181/tests/mock_preview.html in your browser
```

Run automated tests (Python backend + HACS/privacy checks + Node.js frontend module tests):

```bash
python3 -m unittest discover -s tests -v
for f in custom_components/quick_onboard/frontend/*.js; do node --check "$f"; done
node --test tests/test_frontend_modules.mjs
```

---

## License

[MIT License](LICENSE)
