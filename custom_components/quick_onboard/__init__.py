"""The Quick Onboard integration."""

from __future__ import annotations

from pathlib import Path
from typing import Any

from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant

from .const import (
    CONF_FLASH_SECONDS,
    CONF_REQUIRE_ADMIN,
    CONF_SIDEBAR_ICON,
    CONF_SIDEBAR_TITLE,
    DEFAULT_FLASH_SECONDS,
    DEFAULT_REQUIRE_ADMIN,
    DEFAULT_SIDEBAR_ICON,
    DEFAULT_SIDEBAR_TITLE,
    DEFAULT_SIDEBAR_TITLE_ZH,
    DOMAIN,
    FRONTEND_URL_PATH,
    STATIC_URL_PATH,
    VERSION,
    WEBCOMPONENT_NAME,
)

FRONTEND_DIR = Path(__file__).parent / "frontend"


def _default_sidebar_title(hass: HomeAssistant) -> str:
    """Choose a localized default sidebar title based on HA language."""
    lang = getattr(getattr(hass, "config", None), "language", "") or ""
    if str(lang).lower().startswith("zh"):
        return DEFAULT_SIDEBAR_TITLE_ZH
    return DEFAULT_SIDEBAR_TITLE


def _merged_config(hass: HomeAssistant, entry: ConfigEntry) -> dict[str, Any]:
    """Merge entry data and options with sensible defaults."""
    raw: dict[str, Any] = {**entry.data, **entry.options}
    title = str(raw.get(CONF_SIDEBAR_TITLE) or "").strip() or _default_sidebar_title(hass)
    icon = str(raw.get(CONF_SIDEBAR_ICON) or "").strip() or DEFAULT_SIDEBAR_ICON
    require_admin = bool(raw.get(CONF_REQUIRE_ADMIN, DEFAULT_REQUIRE_ADMIN))
    try:
        flash_seconds = int(raw.get(CONF_FLASH_SECONDS, DEFAULT_FLASH_SECONDS))
    except (TypeError, ValueError):
        flash_seconds = DEFAULT_FLASH_SECONDS
    flash_seconds = max(1, min(15, flash_seconds))
    return {
        CONF_SIDEBAR_TITLE: title,
        CONF_SIDEBAR_ICON: icon,
        CONF_REQUIRE_ADMIN: require_admin,
        CONF_FLASH_SECONDS: flash_seconds,
    }


async def _async_register_static_once(hass: HomeAssistant) -> None:
    """Register the static frontend directory once per HA lifecycle."""
    domain_data = hass.data.setdefault(DOMAIN, {})
    if domain_data.get("static_registered"):
        return
    await hass.http.async_register_static_paths(
        [
            StaticPathConfig(
                STATIC_URL_PATH,
                str(FRONTEND_DIR),
                cache_headers=False,
            )
        ]
    )
    domain_data["static_registered"] = True


async def _async_update_listener(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Reload integration when options are updated."""
    await hass.config_entries.async_reload(entry.entry_id)


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up Quick Onboard from a config entry."""
    await _async_register_static_once(hass)

    cfg = _merged_config(hass, entry)
    await panel_custom.async_register_panel(
        hass,
        webcomponent_name=WEBCOMPONENT_NAME,
        frontend_url_path=FRONTEND_URL_PATH,
        sidebar_title=cfg[CONF_SIDEBAR_TITLE],
        sidebar_icon=cfg[CONF_SIDEBAR_ICON],
        module_url=f"{STATIC_URL_PATH}/quick-onboard-panel.js?v={VERSION}",
        embed_iframe=False,
        trust_external=False,
        require_admin=cfg[CONF_REQUIRE_ADMIN],
        config={
            "version": VERSION,
            CONF_FLASH_SECONDS: cfg[CONF_FLASH_SECONDS],
            CONF_SIDEBAR_TITLE: cfg[CONF_SIDEBAR_TITLE],
        },
    )

    entry.async_on_unload(entry.add_update_listener(_async_update_listener))
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload Quick Onboard config entry and remove sidebar panel."""
    frontend.async_remove_panel(hass, FRONTEND_URL_PATH)
    return True
