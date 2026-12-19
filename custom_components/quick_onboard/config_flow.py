"""Config flow and options flow for Quick Onboard."""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant import config_entries
from homeassistant.core import callback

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
)


def _build_schema(defaults: dict[str, Any]) -> vol.Schema:
    """Build voluptuous schema for setup and options forms."""
    return vol.Schema(
        {
            vol.Required(
                CONF_SIDEBAR_TITLE,
                default=defaults.get(CONF_SIDEBAR_TITLE, DEFAULT_SIDEBAR_TITLE),
            ): str,
            vol.Required(
                CONF_SIDEBAR_ICON,
                default=defaults.get(CONF_SIDEBAR_ICON, DEFAULT_SIDEBAR_ICON),
            ): str,
            vol.Required(
                CONF_REQUIRE_ADMIN,
                default=defaults.get(CONF_REQUIRE_ADMIN, DEFAULT_REQUIRE_ADMIN),
            ): bool,
            vol.Required(
                CONF_FLASH_SECONDS,
                default=defaults.get(CONF_FLASH_SECONDS, DEFAULT_FLASH_SECONDS),
            ): vol.All(vol.Coerce(int), vol.Range(min=1, max=15)),
        }
    )


class QuickOnboardConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    """Handle a config flow for Quick Onboard."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> config_entries.ConfigFlowResult:
        """Handle the initial setup step."""
        await self.async_set_unique_id(DOMAIN)
        self._abort_if_unique_id_configured()

        if user_input is not None:
            title = user_input[CONF_SIDEBAR_TITLE].strip() or DEFAULT_SIDEBAR_TITLE
            return self.async_create_entry(
                title=title,
                data={
                    **user_input,
                    CONF_SIDEBAR_TITLE: title,
                },
            )

        lang = getattr(getattr(self.hass, "config", None), "language", "") or ""
        default_title = (
            DEFAULT_SIDEBAR_TITLE_ZH if str(lang).lower().startswith("zh") else DEFAULT_SIDEBAR_TITLE
        )
        return self.async_show_form(
            step_id="user",
            data_schema=_build_schema({CONF_SIDEBAR_TITLE: default_title}),
        )

    @staticmethod
    @callback
    def async_get_options_flow(
        config_entry: config_entries.ConfigEntry,
    ) -> QuickOnboardOptionsFlow:
        """Create the options flow handler."""
        return QuickOnboardOptionsFlow()


class QuickOnboardOptionsFlow(config_entries.OptionsFlow):
    """Handle options flow for Quick Onboard."""

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> config_entries.ConfigFlowResult:
        """Manage panel options."""
        if user_input is not None:
            title = user_input[CONF_SIDEBAR_TITLE].strip() or DEFAULT_SIDEBAR_TITLE
            return self.async_create_entry(
                title="",
                data={
                    **user_input,
                    CONF_SIDEBAR_TITLE: title,
                },
            )

        current = {**self.config_entry.data, **self.config_entry.options}
        return self.async_show_form(
            step_id="init",
            data_schema=_build_schema(current),
        )
