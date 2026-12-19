"""Unit tests for Quick Onboard integration setup, unload, and config/options flows."""

from __future__ import annotations

import importlib
import importlib.util
import sys
import types
import unittest
from dataclasses import dataclass
from pathlib import Path
from typing import Any
from unittest.mock import AsyncMock, MagicMock

REPO_ROOT = Path(__file__).resolve().parents[1]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))


def _install_ha_stubs() -> dict[str, Any]:
    """Install lightweight Home Assistant stubs if HA Core is not installed locally."""
    if importlib.util.find_spec("voluptuous") is None and "voluptuous" not in sys.modules:
        vol_mod = types.ModuleType("voluptuous")

        class _Marker:
            def __init__(self, key: str, default: Any = None) -> None:
                self.schema = key
                self.default = default

            def __hash__(self) -> int:
                return hash(self.schema)

            def __eq__(self, other: object) -> bool:
                return isinstance(other, _Marker) and self.schema == other.schema

        class _Schema:
            def __init__(self, schema: dict[Any, Any]) -> None:
                self.schema = schema

        vol_mod.Required = _Marker  # type: ignore[attr-defined]
        vol_mod.Schema = _Schema  # type: ignore[attr-defined]
        vol_mod.All = lambda *args: args  # type: ignore[attr-defined]
        vol_mod.Coerce = lambda typ: typ  # type: ignore[attr-defined]
        vol_mod.Range = lambda **kwargs: kwargs  # type: ignore[attr-defined]
        sys.modules["voluptuous"] = vol_mod

    ha = types.ModuleType("homeassistant")
    ha_core = types.ModuleType("homeassistant.core")
    ha_ce = types.ModuleType("homeassistant.config_entries")
    ha_comp = types.ModuleType("homeassistant.components")
    ha_frontend = types.ModuleType("homeassistant.components.frontend")
    ha_panel_custom = types.ModuleType("homeassistant.components.panel_custom")
    ha_http = types.ModuleType("homeassistant.components.http")

    class HomeAssistant:
        pass

    def callback(func: Any) -> Any:
        return func

    ha_core.HomeAssistant = HomeAssistant  # type: ignore[attr-defined]
    ha_core.callback = callback  # type: ignore[attr-defined]

    class AbortFlow(Exception):
        def __init__(self, reason: str) -> None:
            super().__init__(reason)
            self.reason = reason

    class ConfigEntry:
        def __init__(
            self,
            entry_id: str = "entry_1",
            data: dict[str, Any] | None = None,
            options: dict[str, Any] | None = None,
        ) -> None:
            self.entry_id = entry_id
            self.data = data or {}
            self.options = options or {}
            self._unloads: list[Any] = []
            self._listeners: list[Any] = []

        def add_update_listener(self, listener: Any) -> Any:
            self._listeners.append(listener)
            return lambda: self._listeners.remove(listener)

        def async_on_unload(self, func: Any) -> None:
            self._unloads.append(func)

    class ConfigFlow:
        def __init_subclass__(cls, domain: str | None = None, **kwargs: Any) -> None:
            super().__init_subclass__(**kwargs)
            cls.domain = domain

        def __init__(self) -> None:
            self.hass: Any = None
            self._unique_id: str | None = None
            self._configured_ids: set[str] = set()

        async def async_set_unique_id(self, unique_id: str) -> None:
            self._unique_id = unique_id

        def _abort_if_unique_id_configured(self) -> None:
            if self._unique_id in self._configured_ids:
                raise AbortFlow("already_configured")

        def async_create_entry(self, *, title: str, data: dict[str, Any]) -> dict[str, Any]:
            return {"type": "create_entry", "title": title, "data": data}

        def async_show_form(self, *, step_id: str, data_schema: Any) -> dict[str, Any]:
            return {"type": "form", "step_id": step_id, "data_schema": data_schema}

    class OptionsFlow:
        def __init__(self) -> None:
            self.config_entry: Any = None

        def async_create_entry(self, *, title: str, data: dict[str, Any]) -> dict[str, Any]:
            return {"type": "create_entry", "title": title, "data": data}

        def async_show_form(self, *, step_id: str, data_schema: Any) -> dict[str, Any]:
            return {"type": "form", "step_id": step_id, "data_schema": data_schema}

    ha_ce.ConfigEntry = ConfigEntry  # type: ignore[attr-defined]
    ha_ce.ConfigFlow = ConfigFlow  # type: ignore[attr-defined]
    ha_ce.OptionsFlow = OptionsFlow  # type: ignore[attr-defined]
    ha_ce.ConfigFlowResult = dict  # type: ignore[attr-defined]

    @dataclass
    class StaticPathConfig:
        url_path: str
        path: str
        cache_headers: bool = True

    ha_http.StaticPathConfig = StaticPathConfig  # type: ignore[attr-defined]
    ha_frontend.async_remove_panel = MagicMock()  # type: ignore[attr-defined]
    ha_panel_custom.async_register_panel = AsyncMock()  # type: ignore[attr-defined]

    ha_comp.frontend = ha_frontend  # type: ignore[attr-defined]
    ha_comp.panel_custom = ha_panel_custom  # type: ignore[attr-defined]
    ha_comp.http = ha_http  # type: ignore[attr-defined]
    ha.config_entries = ha_ce  # type: ignore[attr-defined]
    ha.components = ha_comp  # type: ignore[attr-defined]
    ha.core = ha_core  # type: ignore[attr-defined]

    modules = {
        "homeassistant": ha,
        "homeassistant.core": ha_core,
        "homeassistant.config_entries": ha_ce,
        "homeassistant.components": ha_comp,
        "homeassistant.components.frontend": ha_frontend,
        "homeassistant.components.panel_custom": ha_panel_custom,
        "homeassistant.components.http": ha_http,
    }
    for name, mod in modules.items():
        sys.modules[name] = mod

    return {
        "AbortFlow": AbortFlow,
        "ConfigEntry": ConfigEntry,
        "StaticPathConfig": StaticPathConfig,
        "frontend": ha_frontend,
        "panel_custom": ha_panel_custom,
    }


STUBS = _install_ha_stubs()
qo_init = importlib.import_module("custom_components.quick_onboard")
qo_const = importlib.import_module("custom_components.quick_onboard.const")
qo_flow = importlib.import_module("custom_components.quick_onboard.config_flow")


def _make_mock_hass(language: str = "zh-Hans") -> MagicMock:
    hass = MagicMock()
    hass.data = {}
    hass.config = types.SimpleNamespace(language=language)
    hass.http = MagicMock()
    hass.http.async_register_static_paths = AsyncMock()
    hass.config_entries = MagicMock()
    hass.config_entries.async_reload = AsyncMock()
    return hass


class TestQuickOnboardComponent(unittest.IsolatedAsyncioTestCase):
    """Test setup, reload idempotency, unload, and config/options flows."""

    def setUp(self) -> None:
        STUBS["panel_custom"].async_register_panel.reset_mock()
        STUBS["frontend"].async_remove_panel.reset_mock()

    async def test_setup_and_unload_entry(self) -> None:
        hass = _make_mock_hass("zh-Hans")
        entry = STUBS["ConfigEntry"](
            entry_id="test_1",
            data={
                qo_const.CONF_SIDEBAR_TITLE: "设备快录",
                qo_const.CONF_SIDEBAR_ICON: "mdi:lightning-bolt-circle",
                qo_const.CONF_REQUIRE_ADMIN: True,
                qo_const.CONF_FLASH_SECONDS: 4,
            },
        )

        ok = await qo_init.async_setup_entry(hass, entry)
        self.assertTrue(ok)
        hass.http.async_register_static_paths.assert_awaited_once()

        static_configs = hass.http.async_register_static_paths.await_args.args[0]
        self.assertEqual(len(static_configs), 1)
        self.assertEqual(static_configs[0].url_path, qo_const.STATIC_URL_PATH)
        self.assertFalse(static_configs[0].cache_headers)

        STUBS["panel_custom"].async_register_panel.assert_awaited_once()
        kwargs = STUBS["panel_custom"].async_register_panel.await_args.kwargs
        self.assertEqual(kwargs["webcomponent_name"], qo_const.WEBCOMPONENT_NAME)
        self.assertEqual(kwargs["frontend_url_path"], qo_const.FRONTEND_URL_PATH)
        self.assertEqual(kwargs["sidebar_title"], "设备快录")
        self.assertTrue(kwargs["require_admin"])
        self.assertEqual(kwargs["config"][qo_const.CONF_FLASH_SECONDS], 4)

        # Reloading should NOT register static paths a second time
        await qo_init.async_setup_entry(hass, entry)
        self.assertEqual(hass.http.async_register_static_paths.await_count, 1)

        # Unload removes sidebar panel
        unloaded = await qo_init.async_unload_entry(hass, entry)
        self.assertTrue(unloaded)
        STUBS["frontend"].async_remove_panel.assert_called_once_with(
            hass, qo_const.FRONTEND_URL_PATH
        )

    def test_merged_config_clamps_and_localizes(self) -> None:
        hass_en = _make_mock_hass("en")
        entry_en = STUBS["ConfigEntry"](data={qo_const.CONF_FLASH_SECONDS: 99})
        cfg_en = qo_init._merged_config(hass_en, entry_en)
        self.assertEqual(cfg_en[qo_const.CONF_SIDEBAR_TITLE], qo_const.DEFAULT_SIDEBAR_TITLE)
        self.assertEqual(cfg_en[qo_const.CONF_FLASH_SECONDS], 15)

        hass_zh = _make_mock_hass("zh-Hans")
        entry_zh = STUBS["ConfigEntry"](
            data={qo_const.CONF_FLASH_SECONDS: 0},
            options={qo_const.CONF_REQUIRE_ADMIN: False},
        )
        cfg_zh = qo_init._merged_config(hass_zh, entry_zh)
        self.assertEqual(cfg_zh[qo_const.CONF_SIDEBAR_TITLE], qo_const.DEFAULT_SIDEBAR_TITLE_ZH)
        self.assertEqual(cfg_zh[qo_const.CONF_FLASH_SECONDS], 1)
        self.assertFalse(cfg_zh[qo_const.CONF_REQUIRE_ADMIN])

    async def test_config_flow_single_instance_and_creation(self) -> None:
        flow = qo_flow.QuickOnboardConfigFlow()
        flow.hass = _make_mock_hass("zh-Hans")

        form = await flow.async_step_user(None)
        self.assertEqual(form["type"], "form")
        self.assertEqual(form["step_id"], "user")

        created = await flow.async_step_user(
            {
                qo_const.CONF_SIDEBAR_TITLE: "  设备快录  ",
                qo_const.CONF_SIDEBAR_ICON: "mdi:flash",
                qo_const.CONF_REQUIRE_ADMIN: True,
                qo_const.CONF_FLASH_SECONDS: 3,
            }
        )
        self.assertEqual(created["type"], "create_entry")
        self.assertEqual(created["title"], "设备快录")
        self.assertEqual(created["data"][qo_const.CONF_SIDEBAR_TITLE], "设备快录")

        # Second instance aborts
        flow2 = qo_flow.QuickOnboardConfigFlow()
        flow2.hass = _make_mock_hass("en")
        flow2._configured_ids.add(qo_const.DOMAIN)
        with self.assertRaises(STUBS["AbortFlow"]) as ctx:
            await flow2.async_step_user(None)
        self.assertEqual(ctx.exception.reason, "already_configured")

    async def test_options_flow_updates_entry(self) -> None:
        entry = STUBS["ConfigEntry"](
            data={
                qo_const.CONF_SIDEBAR_TITLE: "Quick Onboard",
                qo_const.CONF_SIDEBAR_ICON: "mdi:lightning-bolt-circle",
                qo_const.CONF_REQUIRE_ADMIN: True,
                qo_const.CONF_FLASH_SECONDS: 3,
            }
        )
        opt_flow = qo_flow.QuickOnboardConfigFlow.async_get_options_flow(entry)
        opt_flow.config_entry = entry

        form = await opt_flow.async_step_init(None)
        self.assertEqual(form["type"], "form")
        self.assertEqual(form["step_id"], "init")

        res = await opt_flow.async_step_init(
            {
                qo_const.CONF_SIDEBAR_TITLE: "Fast Setup",
                qo_const.CONF_SIDEBAR_ICON: "mdi:bolt",
                qo_const.CONF_REQUIRE_ADMIN: False,
                qo_const.CONF_FLASH_SECONDS: 5,
            }
        )
        self.assertEqual(res["type"], "create_entry")
        self.assertEqual(res["data"][qo_const.CONF_SIDEBAR_TITLE], "Fast Setup")
        self.assertEqual(res["data"][qo_const.CONF_FLASH_SECONDS], 5)


if __name__ == "__main__":
    unittest.main()
