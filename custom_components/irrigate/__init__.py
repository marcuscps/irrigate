"""The Irrigate integration."""

from dataclasses import dataclass
import logging
from typing import Any

import probatio

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant

from .const import CONF_CONFIG, DOMAIN, NAME
from .panel import async_register_panel, async_unregister_panel
from .schema import empty_config, format_invalid, validate_config
from .websocket_api import async_register_websocket_api

_LOGGER = logging.getLogger(__name__)


@dataclass
class IrrigateData:
    """Runtime data for a configured Irrigate system."""

    entry_id: str
    config: dict[str, Any]
    invalid_config_error: str | None = None


type IrrigateConfigEntry = ConfigEntry[IrrigateData]


async def async_setup_entry(hass: HomeAssistant, entry: IrrigateConfigEntry) -> bool:
    """Set up Irrigate from a config entry."""
    raw_config = entry.options.get(CONF_CONFIG, empty_config())
    invalid_config_error: str | None = None
    try:
        config = validate_config(raw_config)
    except probatio.Invalid as err:
        invalid_config_error = format_invalid(err)
        _LOGGER.error(
            "Stored Irrigate configuration is invalid (%s); starting with empty config",
            invalid_config_error,
        )
        config = validate_config(empty_config())
    else:
        if config != raw_config:
            hass.config_entries.async_update_entry(
                entry,
                options={**entry.options, CONF_CONFIG: config},
            )

    entry.runtime_data = IrrigateData(
        entry_id=entry.entry_id,
        config=config,
        invalid_config_error=invalid_config_error,
    )

    await async_register_panel(hass)
    async_register_websocket_api(hass)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: IrrigateConfigEntry) -> bool:
    """Unload a config entry."""
    return True


async def async_remove_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Remove the configurator panel when the entry is deleted."""
    if not hass.config_entries.async_entries(DOMAIN):
        async_unregister_panel(hass)


__all__ = ["NAME", "IrrigateData", "async_setup_entry", "async_unload_entry"]
