"""Config flow for the Irrigate integration."""

import logging

import voluptuous as vol

from homeassistant import config_entries
from homeassistant.config_entries import OptionsFlowWithConfigEntry
from homeassistant.core import callback
from homeassistant.helpers import selector

from . import IrrigateConfigEntry
from .const import DOMAIN, NAME

_LOGGER = logging.getLogger(__package__)


@config_entries.HANDLERS.register(DOMAIN)
class IrrigateFlow(config_entries.ConfigFlow, domain=DOMAIN):
    """Irrigate config flow."""

    VERSION = 1

    async def async_step_user(self, user_input=None):
        """Handle a flow initialized by the user.

        We don't need any config for base setup, so we just activate
        (but only for one instance)
        """

        # if self._async_current_entries():
        #     return self.async_abort(reason="single_instance_allowed")

        # if user_input is not None:
        #     # create the integration!
        #     return self.async_create_entry(
        #         title=NAME, data={"source": "user"}, description=NAME
        #     )

        # return self.async_show_form(
        #     step_id="user", description_placeholders={"name": NAME}
        # )

        if user_input is not None:
            # create the integration!
            return self.async_create_entry(
                title=NAME,
                data={"source": "user", "entity_id": user_input["entity_id"]},
                description=NAME,
            )

        return IrrigateConfigFlow().async_step_init()

        # return self.async_show_form(
        #     step_id="user",
        #     data_schema=vol.Schema(
        #         {
        #             # vol.Required("main_valve_entity_id"): selector.EntitySelector(
        #             #     selector.EntitySelectorConfig(
        #             #         domain="switch",
        #             #         # device_class="water",
        #             #         multiple=False,
        #             #     )
        #             # ),
        #             vol.Required("entity_id"): str,
        #         }
        #     ),
        # )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry):
        """Options flow for Irrigate."""
        return IrrigateOptionsFlowHandler(config_entry)


@config_entries.HANDLERS.register(DOMAIN)
class IrrigateConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    """Irrigate config flow."""

    VERSION = 1

    async def async_step_init(self, user_input=None):
        """Show the configuration menu."""

        messages = {}

        # return await self.async_step_globalopts()
        return self.async_show_menu(
            step_id="init",
            menu_options={
                "globalopts": "Global Options",
                "zones": "Manage Zones",
                "sequences": "Manage Sequences",
                "schedules": "Manage Schedules",
            },
            description_placeholders=messages,
        )

    async def async_step_globalopts(self, user_input=None):
        """Handle global options flow."""
        if user_input is not None:
            if user_input.get("action") == "Back":
                return await self.async_step_init()

            self.options.update(user_input)
            return await self._update_options()

        data_schema = {
            vol.Required("action", default="Back"): vol.In(["Back", "Save"]),
        }

        messages = {}

        return self.async_show_form(
            step_id="globalopts",
            data_schema=vol.Schema(data_schema),
            description_placeholders=messages,
        )

    async def async_step_zones(self, user_input=None):
        """Configure zones."""
        if user_input is not None:
            if user_input.get("action") == "Back":
                return await self.async_step_init()

            self.options.update(user_input)
            return await self._update_options()

        data_schema = {
            vol.Required("action", default="Back"): vol.In(["Back", "Save"]),
        }

        messages = {}

        return self.async_show_form(
            step_id="zones",
            data_schema=vol.Schema(data_schema),
            description_placeholders=messages,
        )

    async def async_step_sequences(self, user_input=None):
        """Configure sequences."""
        if user_input is not None:
            if user_input.get("action") == "Back":
                return await self.async_step_init()

            self.options.update(user_input)
            return await self._update_options()

        data_schema = {
            vol.Required("action", default="Back"): vol.In(["Back", "Save"]),
        }

        messages = {}

        return self.async_show_form(
            step_id="sequences",
            data_schema=vol.Schema(data_schema),
            description_placeholders=messages,
        )

    async def async_step_schedules(self, user_input=None):
        """Configure schedules."""
        if user_input is not None:
            if user_input.get("action") == "Back":
                return await self.async_step_init()

            self.options.update(user_input)
            return await self._update_options()

        data_schema = {
            vol.Required("action", default="Back"): vol.In(["Back", "Save"]),
        }

        messages = {}

        return self.async_show_form(
            step_id="schedules",
            data_schema=vol.Schema(data_schema),
            description_placeholders=messages,
        )

    async def _update_options(self):
        """Update config entry options."""
        _LOGGER.info("Options updated: %s", self.options)
        return self.async_create_entry(title=NAME, data=self.options)


class IrrigateOptionsFlowHandler(OptionsFlowWithConfigEntry):
    """Config flow options handler for Irrigate."""

    def __init__(self, config_entry: IrrigateConfigEntry) -> None:
        """Initialize HACS options flow."""
        super().__init__(config_entry)
        # self.zones = dict[str, IrrigateZone]

    async def async_step_init(self, user_input=None):
        """Show the configuration menu."""

        messages = {}

        # return await self.async_step_globalopts()
        return self.async_show_menu(
            step_id="init",
            menu_options={
                "globalopts": "Global Options",
                "zones": "Manage Zones",
                "sequences": "Manage Sequences",
                "schedules": "Manage Schedules",
            },
            description_placeholders=messages,
        )

    async def async_step_globalopts(self, user_input=None):
        """Handle global options flow."""
        if user_input is not None:
            if user_input.get("action") == "Back":
                return await self.async_step_init()

            self.options.update(user_input)
            return await self._update_options()

        data_schema = {
            # vol.Required(
            #     CONF_MAX_RADIUS,
            #     default=self.options.get(CONF_MAX_RADIUS, DEFAULT_MAX_RADIUS),
            # ): vol.Coerce(float),
            # vol.Required(
            #     CONF_MAX_VELOCITY,
            #     default=self.options.get(CONF_MAX_VELOCITY, DEFAULT_MAX_VELOCITY),
            # ): vol.Coerce(float),
            # vol.Required(
            #     CONF_DEVTRACK_TIMEOUT,
            #     default=self.options.get(
            #         CONF_DEVTRACK_TIMEOUT, DEFAULT_DEVTRACK_TIMEOUT
            #     ),
            # ): vol.Coerce(int),
            # vol.Required(
            #     CONF_UPDATE_INTERVAL,
            #     default=self.options.get(CONF_UPDATE_INTERVAL, DEFAULT_UPDATE_INTERVAL),
            # ): vol.Coerce(float),
            # vol.Required(
            #     CONF_SMOOTHING_SAMPLES,
            #     default=self.options.get(
            #         CONF_SMOOTHING_SAMPLES, DEFAULT_SMOOTHING_SAMPLES
            #     ),
            # ): vol.Coerce(int),
            # vol.Required(
            #     CONF_ATTENUATION,
            #     default=self.options.get(CONF_ATTENUATION, DEFAULT_ATTENUATION),
            # ): vol.Coerce(float),
            # vol.Required(
            #     CONF_REF_POWER,
            #     default=self.options.get(CONF_REF_POWER, DEFAULT_REF_POWER),
            # ): vol.Coerce(float),
            vol.Required("action", default="Back"): vol.In(["Back", "Save"]),
        }

        messages = {}

        return self.async_show_form(
            step_id="globalopts",
            data_schema=vol.Schema(data_schema),
            description_placeholders=messages,
        )

    async def async_step_zones(self, user_input=None):
        """Configure zones."""
        if user_input is not None:
            if user_input.get("action") == "Back":
                return await self.async_step_init()

            self.options.update(user_input)
            return await self._update_options()

        data_schema = {
            # vol.Optional(
            #     CONF_DEVICES,
            #     default=self.options.get(CONF_DEVICES, []),
            # ): SelectSelector(
            #     SelectSelectorConfig(options=options_list, multiple=True)
            # ),
            vol.Required("action", default="Back"): vol.In(["Back", "Save"]),
        }

        messages = {}

        return self.async_show_form(
            step_id="zones",
            data_schema=vol.Schema(data_schema),
            description_placeholders=messages,
        )

    async def async_step_sequences(self, user_input=None):
        """Configure sequences."""
        if user_input is not None:
            if user_input.get("action") == "Back":
                return await self.async_step_init()

            self.options.update(user_input)
            return await self._update_options()

        data_schema = {
            # vol.Optional(
            #     CONF_DEVICES,
            #     default=self.options.get(CONF_DEVICES, []),
            # ): SelectSelector(
            #     SelectSelectorConfig(options=options_list, multiple=True)
            # ),
            vol.Required("action", default="Back"): vol.In(["Back", "Save"]),
        }

        messages = {}

        return self.async_show_form(
            step_id="sequences",
            data_schema=vol.Schema(data_schema),
            description_placeholders=messages,
        )

    async def async_step_schedules(self, user_input=None):
        """Configure schedules."""
        if user_input is not None:
            if user_input.get("action") == "Back":
                return await self.async_step_init()

            self.options.update(user_input)
            return await self._update_options()

        data_schema = {
            # vol.Optional(
            #     CONF_DEVICES,
            #     default=self.options.get(CONF_DEVICES, []),
            # ): SelectSelector(
            #     SelectSelectorConfig(options=options_list, multiple=True)
            # ),
            vol.Required("action", default="Back"): vol.In(["Back", "Save"]),
        }

        messages = {}

        return self.async_show_form(
            step_id="schedules",
            data_schema=vol.Schema(data_schema),
            description_placeholders=messages,
        )

    async def _update_options(self):
        """Update config entry options."""
        _LOGGER.info("Options updated: %s", self.options)
        return self.async_create_entry(title=NAME, data=self.options)


#     async def async_step_user(
#         self, user_input: dict[str, Any] | None = None
#     ) -> config_entries.ConfigFlowResult:
#         """Handle 1-Wire config flow start."""
#         errors: dict[str, str] = {}
#         _LOGGER.warning("async_step_user - BEGIN")
#         if user_input:
#             self._async_abort_entries_match(
#                 # {CONF_HOST: user_input[CONF_HOST], CONF_PORT: user_input[CONF_PORT]}
#                 {}
#             )

#             # await validate_input(self.hass, user_input, errors)
#             # if not errors:
#             #     return self.async_create_entry(
#             #         title=user_input[CONF_HOST], data=user_input
#             #     )

#         return self.async_show_form(
#             step_id="user",
#             data_schema=self.add_suggested_values_to_schema(
#                 SCHEMA_SETTINGS, user_input
#             ),
#             errors=errors,
#         )

#     async def async_step_zones(self, info):
#         _LOGGER.warning("async_step_zones - BEGIN")
#         if info is not None:
#             _LOGGER.warning("async_step_zones - None")
#             pass  # TODO: process info

#         _LOGGER.warning("async_step_zones - returning form")
#         return self.async_show_form(
#             step_id="zones",
#             data_schema=[SCHEMA_ZONE],
#         )

#     async def async_step_sequences(self, info):
#         _LOGGER.warning("async_step_sequences - BEGIN")
#         if info is not None:
#             _LOGGER.warning("async_step_sequences - None")
#             pass  # TODO: process info

#         _LOGGER.warning("async_step_sequences - returning form")
#         return self.async_show_form(
#             step_id="sequences",
#             data_schema=[SCHEMA_SEQUENCE],
#         )

#     # async def async_step_reconfigure(
#     #     self, user_input: dict[str, Any] | None = None
#     # ) -> ConfigFlowResult:
#     #     """Handle 1-Wire reconfiguration."""
#     #     errors: dict[str, str] = {}
#     #     reconfigure_entry = self._get_reconfigure_entry()
#     #     if user_input:
#     #         self._async_abort_entries_match(
#     #             {CONF_HOST: user_input[CONF_HOST], CONF_PORT: user_input[CONF_PORT]}
#     #         )

#     #         await validate_input(self.hass, user_input, errors)
#     #         if not errors:
#     #             return self.async_update_reload_and_abort(
#     #                 reconfigure_entry, data_updates=user_input
#     #             )

#     #     return self.async_show_form(
#     #         step_id="reconfigure",
#     #         data_schema=self.add_suggested_values_to_schema(
#     #             DATA_SCHEMA, reconfigure_entry.data | (user_input or {})
#     #         ),
#     #         description_placeholders={"name": reconfigure_entry.title},
#     #         errors=errors,
#     #     )

#     async def async_step_hassio(
#         self, discovery_info: HassioServiceInfo
#     ) -> config_entries.ConfigFlowResult:
#         """Handle hassio discovery."""
#         _LOGGER.warning("async_step_hassio - BEGIN")
#         await self._async_handle_discovery_without_unique_id()

#         self._discovery_data = {
#             "title": discovery_info.config["addon"],
#             # CONF_HOST: discovery_info.config[CONF_HOST],
#             # CONF_PORT: discovery_info.config[CONF_PORT],
#         }

#         _LOGGER.warning("async_step_hassio - Creating")
#         return await self.async_step_discovery_confirm()

#     async def async_step_zeroconf(
#         self, discovery_info: ZeroconfServiceInfo
#     ) -> config_entries.ConfigFlowResult:
#         """Handle zeroconf discovery."""
#         _LOGGER.warning("async_step_zeroconf - BEGIN")
#         await self._async_handle_discovery_without_unique_id()

#         self._discovery_data = {
#             "title": discovery_info.name,
#             # CONF_HOST: discovery_info.hostname,
#             # CONF_PORT: discovery_info.port,
#         }
#         _LOGGER.warning("async_step_zeroconf - Creating")
#         return await self.async_step_discovery_confirm()

#     async def async_step_discovery_confirm(
#         self, user_input: dict[str, Any] | None = None
#     ) -> config_entries.ConfigFlowResult:
#         """Confirm discovery."""
#         _LOGGER.warning("async_step_discovery_confirm - BEGIN")
#         errors: dict[str, str] = {}
#         if user_input is not None:
#             _LOGGER.warning("async_step_discovery_confirm - OFF")
#             data = {
#                 # CONF_HOST: self._discovery_data[CONF_HOST],
#                 # CONF_PORT: self._discovery_data[CONF_PORT],
#             }
#             # await validate_input(self.hass, data, errors)
#             if not errors:
#                 return self.async_create_entry(
#                     title=self._discovery_data["title"], data=data
#                 )

#         _LOGGER.warning("async_step_discovery_confirm - Creating")
#         return self.async_show_form(
#             step_id="discovery_confirm",
#             # description_placeholders={"host": self._discovery_data[CONF_HOST]},
#             description_placeholders={},
#             errors=errors,
#         )

#     @staticmethod
#     @callback
#     def async_get_options_flow(config_entry):
#         _LOGGER.warning("async_get_options_flow - BEGIN")
#         if config_entry.options.get("unique_id", None) is not None:
#             return OptionsFlowHandler(config_entry)
#         return EmptyOptions(config_entry)


# class OptionsFlowHandler(config_entries.OptionsFlow):
#     def __init__(self, config_entry):
#         self.config_entry = config_entry


# class EmptyOptions(config_entries.OptionsFlow):
#     def __init__(self, config_entry):
#         self.config_entry = config_entry
