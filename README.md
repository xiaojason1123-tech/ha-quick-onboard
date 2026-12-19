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
  - **Local Smart Pre-fill**: Automatically infers device categories, learns per-model naming & label habits (`PatternMemory`), auto-increments room numbers (`Living Room Spot 1 → 2 → 3`), generates clean ASCII `entity_id` slugs (with built-in dictionary + Chinese pinyin fallback), suggests spoken aliases and Assist defaults — always with 1-tap **Revert**.
  - **Optional On-Demand AI Polish (`✨ AI Suggest` / `✨ Batch AI Polish`)**: Pure-frontend discovery of your existing HA Conversation/LLM Agents (OpenAI, Gemini, Anthropic, Ollama, etc.) via `conversation.process`. Every AI suggestion is shown in a **before/after Diff preview** before anything is applied.
- **Room Walk Mode, Batch Workbench & Layered Editor**:
  - **Room Walk Mode**: Pin your current room in the top bar; opening unorganized devices or Live Catch triggers automatically assigns that room and increments sequence numbers.
  - **Multi-Select Batch Dock**: Select individual cards, groups, or all visible devices to batch-assign areas, add/remove labels, toggle Assist exposure, hide Identify buttons, or run Batch AI Polish.
  - **Layered Focused Editor**: Single-primary unorganized devices open in a clean compact view (Area, Name, Labels, Assist) with 1-tap expand for advanced entity settings (`entity_id`, aliases, hidden, disabled entities).
- **Rapid Walk-Around Hardware Identification + Safety Guard**:
  - **Lights**: `[⚡ Flash 3s]` turns on/blinks a light and restores original state & brightness, with **`[⚡ Save & Flash Next]`** combo workflow.
  - **Covers**: `[🪟 Jog]` nudges curtain position by ±15% and restores after 4 seconds.
  - **Identify Buttons**: `[🔔 Identify]` triggers non-destructive `button.press` (and auto-hides on save).
  - **Switches**: `[⚠️ Test 2s]` requires explicit confirmation to prevent cutting power to routers, NAS, hubs, or smart lights.
  - **Live Event Catcher (`📡 Live Catch`)**: Subscribes to `state_changed` — press a wireless button, flip a cube, or trigger a sensor to pin it to the top.
- **Smart Health Audit, Session Undo & Full Area/Label Management**:
  - **Smart Audit**: Scans for 6 actionable issues (risky/diagnostic entities exposed to Assist, unhidden Identify buttons, redundant generic entity names, duplicate device names, low battery `<20%`, offline devices) with **1-click Auto-Fix**.
  - **Session Undo (20 steps)**: Every single save, batch edit, audit fix, or YAML import can be cleanly reverted in 1 click (including reversed `entity_id` renames).
  - **Area/Floor Grouping & In-Panel Management**: Group by Area/Floor or Model; create, edit (including Floor assignment), and safely delete Areas & Labels right inside the panel.
- **YAML Bidirectional Sync (Export & Import Diff)**:
  - Export standard `devices.yaml` for Git version control, or paste/upload a `devices.yaml` to preview field-level Diffs and selectively write back to HA (with `entity_id` renames unchecked by default for safety).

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
