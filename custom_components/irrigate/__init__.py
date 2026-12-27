from dataclasses import dataclass
import logging
from typing import TYPE_CHECKING, Self

from integrationhelper.const import CC_STARTUP_VERSION

from homeassistant.core import HomeAssistant, ServiceCall, callback
from homeassistant.helpers.typing import ConfigType

from .const import DOMAIN, ISSUE_URL, PLATFORMS, STARTUP_MESSAGE, VERSION

if TYPE_CHECKING:
    from homeassistant.config_entries import ConfigEntry

type IrrigateConfigEntry = ConfigEntry[IrrigateData]


_LOGGER = logging.getLogger(__package__)


@dataclass
class IrrigateZoneData:
    """Holds data for a single zone."""

    id: str
    name: str
    entity_id: str
    zones: [Self]


@dataclass
class IrrigateData:
    """Holds global data for Irrigate."""

    # zones: [IrrigateZoneData] = []


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    @callback
    def handle_run(call: ServiceCall) -> None:
        """Handle the service action call."""
        name = call.data.get("name", "default_name")

        hass.states.async_set("irrigate.run", name)

    """Set up this component using YAML."""
    if config.get(DOMAIN) is None:
        # Config flow setup if no YAML config exists
        return True

    # Log startup message
    _LOGGER.info(
        CC_STARTUP_VERSION.format(name=DOMAIN, version=VERSION, issue_link=ISSUE_URL)
    )

    hass.services.async_register(DOMAIN, "run", handle_run)

    return True


async def async_setup_entry(hass: HomeAssistant, entry: IrrigateConfigEntry) -> bool:
    """Set up this integration using UI."""
    if hass.data.get(DOMAIN) is None:
        _LOGGER.info(STARTUP_MESSAGE)

    entry.runtime_data = IrrigateData()

    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)

    entry.async_on_unload(entry.add_update_listener(async_reload_entry))

    return True


async def async_reload_entry(hass: HomeAssistant, entry: IrrigateConfigEntry) -> None:
    """Reload config entry."""
    hass.config_entries.async_schedule_reload(entry.entry_id)
