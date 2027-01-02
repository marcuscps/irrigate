"""WebSocket API for the Irrigate configurator."""

import logging
from typing import Any

import probatio

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError

from .const import CONF_CONFIG, DOMAIN
from .planner import build_plan
from .schema import config_warnings, format_invalid, validate_config

_LOGGER = logging.getLogger(__name__)

DATA_WS_REGISTERED = f"{DOMAIN}_websocket_registered"


def _get_entry(hass: HomeAssistant, msg: dict[str, Any]):
    """Resolve the config entry addressed by a WS message."""
    entry_id = msg.get("entry_id")
    if entry_id:
        return hass.config_entries.async_get_entry(entry_id)
    entries = hass.config_entries.async_entries(DOMAIN)
    if len(entries) == 1:
        return entries[0]
    return None


@websocket_api.websocket_command(
    {
        probatio.Required("type"): "irrigate/config/get",
        probatio.Optional("entry_id"): str,
    }
)
@websocket_api.require_admin
@callback
def websocket_get_config(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Return the stored configuration for the configurator."""
    entry = _get_entry(hass, msg)
    if entry is None:
        connection.send_error(
            msg["id"], websocket_api.ERR_NOT_FOUND, "Config entry not found"
        )
        return

    config = entry.runtime_data.config
    warnings = config_warnings(config)
    if entry.runtime_data.invalid_config_error is not None:
        warnings.insert(
            0,
            f"Stored configuration is invalid ({entry.runtime_data.invalid_config_error}); "
            "starting with an empty configuration",
        )
    connection.send_result(
        msg["id"],
        {
            "entry_id": entry.entry_id,
            "title": entry.title,
            "config": config,
            "warnings": warnings,
        },
    )


@websocket_api.websocket_command(
    {
        probatio.Required("type"): "irrigate/config/save",
        probatio.Optional("entry_id"): str,
        probatio.Required("config"): dict,
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def websocket_save_config(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Validate and persist a configuration document."""
    entry = _get_entry(hass, msg)
    if entry is None:
        connection.send_error(
            msg["id"], websocket_api.ERR_NOT_FOUND, "Config entry not found"
        )
        return

    try:
        validated = validate_config(msg["config"])
    except probatio.Invalid as err:
        connection.send_error(msg["id"], "invalid_config", format_invalid(err))
        return

    hass.config_entries.async_update_entry(
        entry, options={**entry.options, CONF_CONFIG: validated}
    )
    entry.runtime_data.config = validated
    entry.runtime_data.invalid_config_error = None
    await entry.runtime_data.runtime.async_update_config(validated)
    connection.send_result(
        msg["id"],
        {
            "config": validated,
            "warnings": config_warnings(validated),
        },
    )


@websocket_api.websocket_command(
    {
        probatio.Required("type"): "irrigate/timeline/preview",
        probatio.Optional("entry_id"): str,
        probatio.Optional("config"): dict,
        probatio.Required("sequence_id"): str,
        probatio.Optional("scale"): probatio.All(
            probatio.Coerce(float), probatio.Range(min=0.0001, max=1000)
        ),
        probatio.Optional("duration_s"): probatio.All(
            probatio.Coerce(float), probatio.Range(min=0, max=604800)
        ),
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def websocket_preview_timeline(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Build a timeline and run static analysis without saving."""
    entry = _get_entry(hass, msg)
    if entry is None:
        connection.send_error(
            msg["id"], websocket_api.ERR_NOT_FOUND, "Config entry not found"
        )
        return

    if "config" in msg:
        try:
            config = validate_config(msg["config"])
        except probatio.Invalid as err:
            connection.send_error(msg["id"], "invalid_config", format_invalid(err))
            return
    else:
        config = entry.runtime_data.config

    try:
        plan = build_plan(
            config,
            msg["sequence_id"],
            scale=msg.get("scale"),
            duration_s=msg.get("duration_s"),
        )
    except ValueError as err:
        connection.send_error(msg["id"], "invalid_request", str(err))
        return

    plan["config_warnings"] = config_warnings(config)
    connection.send_result(msg["id"], plan)


@websocket_api.websocket_command(
    {
        probatio.Required("type"): "irrigate/runtime/status",
        probatio.Optional("entry_id"): str,
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def websocket_runtime_status(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Return active runs, sequence states, schedules and weather status."""
    entry = _get_entry(hass, msg)
    if entry is None:
        connection.send_error(
            msg["id"], websocket_api.ERR_NOT_FOUND, "Config entry not found"
        )
        return
    connection.send_result(
        msg["id"], await entry.runtime_data.runtime.async_status_payload()
    )


@websocket_api.websocket_command(
    {
        probatio.Required("type"): "irrigate/runtime/history",
        probatio.Optional("entry_id"): str,
        probatio.Optional("sequence_id"): str,
        probatio.Optional("limit"): probatio.All(
            probatio.Coerce(int), probatio.Range(min=1, max=100)
        ),
    }
)
@websocket_api.require_admin
@callback
def websocket_runtime_history(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Return recent finished runs."""
    entry = _get_entry(hass, msg)
    if entry is None:
        connection.send_error(
            msg["id"], websocket_api.ERR_NOT_FOUND, "Config entry not found"
        )
        return
    connection.send_result(
        msg["id"],
        entry.runtime_data.runtime.history_payload(
            sequence_id=msg.get("sequence_id"), limit=msg.get("limit", 20)
        ),
    )


@websocket_api.websocket_command(
    {
        probatio.Required("type"): "irrigate/runtime/start_sequence",
        probatio.Optional("entry_id"): str,
        probatio.Required("sequence_id"): str,
        probatio.Optional("scale"): probatio.All(
            probatio.Coerce(float), probatio.Range(min=0.0001, max=1000)
        ),
        probatio.Optional("duration_s"): probatio.All(
            probatio.Coerce(float), probatio.Range(min=0, max=604800)
        ),
        probatio.Optional("use_weather"): bool,
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def websocket_runtime_start_sequence(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Start a sequence run from the panel."""
    entry = _get_entry(hass, msg)
    if entry is None:
        connection.send_error(
            msg["id"], websocket_api.ERR_NOT_FOUND, "Config entry not found"
        )
        return
    try:
        result = await entry.runtime_data.runtime.async_start_sequence(
            msg["sequence_id"],
            scale=msg.get("scale"),
            duration_s=msg.get("duration_s"),
            use_weather=bool(msg.get("use_weather", False)),
        )
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "invalid_request", str(err))
        return
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        probatio.Required("type"): "irrigate/runtime/start_zone",
        probatio.Optional("entry_id"): str,
        probatio.Required("zone_id"): str,
        probatio.Optional("duration_s"): probatio.All(
            probatio.Coerce(float), probatio.Range(min=0.0001, max=604800)
        ),
        probatio.Optional("use_weather"): bool,
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def websocket_runtime_start_zone(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Start a manual zone run from the panel."""
    entry = _get_entry(hass, msg)
    if entry is None:
        connection.send_error(
            msg["id"], websocket_api.ERR_NOT_FOUND, "Config entry not found"
        )
        return
    try:
        result = await entry.runtime_data.runtime.async_start_zone(
            msg["zone_id"],
            msg.get("duration_s"),
            use_weather=bool(msg.get("use_weather", False)),
        )
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "invalid_request", str(err))
        return
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        probatio.Required("type"): "irrigate/runtime/pause",
        probatio.Optional("entry_id"): str,
        probatio.Optional("run_id"): str,
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def websocket_runtime_pause(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Pause one active run or all running runs."""
    entry = _get_entry(hass, msg)
    if entry is None:
        connection.send_error(
            msg["id"], websocket_api.ERR_NOT_FOUND, "Config entry not found"
        )
        return
    try:
        result = await entry.runtime_data.runtime.async_pause_run(msg.get("run_id"))
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "invalid_request", str(err))
        return
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        probatio.Required("type"): "irrigate/runtime/resume",
        probatio.Optional("entry_id"): str,
        probatio.Optional("run_id"): str,
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def websocket_runtime_resume(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Resume one paused run or all paused runs."""
    entry = _get_entry(hass, msg)
    if entry is None:
        connection.send_error(
            msg["id"], websocket_api.ERR_NOT_FOUND, "Config entry not found"
        )
        return
    try:
        result = await entry.runtime_data.runtime.async_resume_run(msg.get("run_id"))
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "invalid_request", str(err))
        return
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        probatio.Required("type"): "irrigate/runtime/cancel",
        probatio.Optional("entry_id"): str,
        probatio.Optional("run_id"): str,
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def websocket_runtime_cancel(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Cancel one active run or all active runs."""
    entry = _get_entry(hass, msg)
    if entry is None:
        connection.send_error(
            msg["id"], websocket_api.ERR_NOT_FOUND, "Config entry not found"
        )
        return
    try:
        result = await entry.runtime_data.runtime.async_cancel_run(msg.get("run_id"))
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "invalid_request", str(err))
        return
    connection.send_result(msg["id"], result)


@callback
def async_register_websocket_api(hass: HomeAssistant) -> None:
    """Register the Irrigate WebSocket commands once."""
    if hass.data.get(DATA_WS_REGISTERED):
        return
    websocket_api.async_register_command(hass, websocket_get_config)
    websocket_api.async_register_command(hass, websocket_save_config)
    websocket_api.async_register_command(hass, websocket_preview_timeline)
    websocket_api.async_register_command(hass, websocket_runtime_status)
    websocket_api.async_register_command(hass, websocket_runtime_history)
    websocket_api.async_register_command(hass, websocket_runtime_start_sequence)
    websocket_api.async_register_command(hass, websocket_runtime_start_zone)
    websocket_api.async_register_command(hass, websocket_runtime_pause)
    websocket_api.async_register_command(hass, websocket_runtime_resume)
    websocket_api.async_register_command(hass, websocket_runtime_cancel)
    hass.data[DATA_WS_REGISTERED] = True
