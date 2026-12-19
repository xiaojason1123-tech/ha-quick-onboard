# Quick Onboard for Home Assistant

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://github.com/hacs/integration)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

[简体中文文档 (README_zh.md)](README_zh.md)

**Quick Onboard** is a zero-dependency, mobile-first Home Assistant custom integration that registers a native sidebar workbench (`Quick Onboard` / `设备快录`) for **rapidly identifying, naming, assigning areas, tagging, managing Assist exposure, and exporting YAML inventories** for dozens or hundreds of smart home devices.

No external Docker containers, no Long-Lived Access Tokens, no `configuration.yaml` edits, and **zero AI tokens** required.

---

## Key Features

- **100% Native & Generic**: Reads your live Home Assistant registries (`Area`, `Label`, `Device`, `Entity`, `ConfigEntry`, and `Assist Exposure`) directly over WebSocket. Zero hardcoded rooms, labels, or integrations.
- **In-Panel Area & Label Creation**: Create missing Rooms (`+ Area`) and color-coded Labels (`+ Label`) right inside the onboarding flow without leaving the page.
- **Rapid Walk-Around Hardware Identification**:
  - **Lights**: `[⚡ Flash 3s]` turns a light on at 100% (or blinks it if already on) and automatically restores its original state & brightness. Includes a **`[⚡ Save & Flash Next]`** combo wizard button!
  - **Covers**: `[🪟 Jog]` nudges curtain position by ±15% and restores after 4 seconds.
  - **Identify Buttons**: `[🔔 Identify]` triggers non-destructive `button.press` signals (and auto-hides identify buttons on save).
  - **Switches (Power-Cut Guard)**: Prioritizes `Identify` when available; toggling `[⚠️ Test 2s]` requires an explicit safety confirmation dialog to prevent accidentally cutting power to routers, NAS, hubs, or smart lights.
- **Live Event Catcher (`📡 Live Catch`)**: Subscribes to Home Assistant `state_changed` events — press any wireless switch, flip a cube, or trigger a door/motion sensor to pin it to the top with a 1-tap `[Edit Now]` button.
- **Smart `entity_id` Protection & Collision Avoidance**:
  - Unorganized devices suggest clean ASCII slugs (`Smart Slug` / `Keep Original` / `Manual`) with automatic `_2`/`_3` duplicate collision avoidance.
  - Already-organized devices default **LOCKED (`🔒`)** with a clear warning before unlocking so existing automations & dashboards are not accidentally broken.
  - Single-primary-entity devices follow Home Assistant's anti-duplicate naming convention (blank entity name inherits device name cleanly).
- **Assist Voice Exposure + 1-Tap `🛡️ Always-On Guard`**:
  - Toggle Assist (`conversation`) exposure directly on each entity row.
  - For smart-bulb wall switch relays, 1-tap `🛡️ Always-On Guard` simultaneously hides the switch entity, disables Assist exposure, selects any matching protection label (`Always-On`/`Keep-On`/`常供电`), and unchecks away/sleep auto-off labels.
- **Smart Filtering & `devices.yaml` Export**:
  - Filter by status (`Needs Setup` / `Organized` / `All`), by Integration / Hub (ideal for onboarding one hub at a time), by Model (with optional Group by Model), search text, and hide virtual/system devices.
  - 1-click preview, copy, or download a clean `devices.yaml` inventory for Git version control.

---

## Requirements

- Home Assistant Core **2025.1.0** or newer.
- Administrator account (by default `require_admin` is enabled; configurable in Integration Options).

---

## Installation

### Option 1: HACS (Custom Repository — Recommended)

1. Open **HACS** in Home Assistant.
2. Click the three-dot menu (`⋮`) in the top right → **Custom repositories**.
3. Add repository URL: `https://github.com/YOUR_GITHUB_USERNAME/ha-quick-onboard`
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

You can preview and test the entire UI locally with 10 simulated devices:

```bash
cd ha-quick-onboard
python3 -m http.server 8181
# Open http://localhost:8181/tests/mock_preview.html in your browser
```

Run automated tests:

```bash
python3 -m pytest -v
node --check custom_components/quick_onboard/frontend/quick-onboard-panel.js
```

---

## License

[MIT License](LICENSE)
