"""Config flow for Irrigate."""

from typing import Any

from homeassistant import config_entries
from homeassistant.core import callback

from .const import CONF_CONFIG, DOMAIN, NAME
from .schema import empty_config


class IrrigateConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    """Handle creation of an Irrigate system entry."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> config_entries.ConfigFlowResult:
        """Create the single Irrigate entry; zones are edited in the panel."""
        if self._async_current_entries():
            return self.async_abort(reason="single_instance_allowed")

        if user_input is not None:
            return self.async_create_entry(
                title=NAME,
                data={},
                options={CONF_CONFIG: empty_config()},
            )

        return self.async_show_form(step_id="user")

    @staticmethod
    @callback
    def async_get_options_flow(
        config_entry: config_entries.ConfigEntry,
    ) -> IrrigateOptionsFlow:
        """Return the options flow."""
        return IrrigateOptionsFlow()


class IrrigateOptionsFlow(config_entries.OptionsFlow):
    """Options flow that points users to the configurator panel."""

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> config_entries.ConfigFlowResult:
        """Abort and explain that configuration lives in the sidebar panel."""
        return self.async_abort(reason="open_panel")
