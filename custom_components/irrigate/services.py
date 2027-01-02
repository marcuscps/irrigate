"""Services for starting and controlling Irrigate runs."""

import probatio

from homeassistant.core import (
    HassJobType,
    HomeAssistant,
    ServiceCall,
    ServiceResponse,
    SupportsResponse,
    callback,
)
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv

from .const import (
    DATA_SERVICES_REGISTERED,
    DOMAIN,
    SERVICE_CANCEL_RUN,
    SERVICE_PAUSE_RUN,
    SERVICE_RESUME_RUN,
    SERVICE_START_SEQUENCE,
    SERVICE_START_ZONE,
    SERVICE_TRIGGER_SCHEDULE,
)
from .runtime import IrrigateRuntime

START_SEQUENCE_SCHEMA = probatio.Schema(
    {
        probatio.Required("sequence_id"): cv.string,
        probatio.Optional("scale"): probatio.All(
            probatio.Coerce(float), probatio.Range(min=0.0001, max=1000)
        ),
        probatio.Optional("duration_s"): probatio.All(
            probatio.Coerce(float), probatio.Range(min=0, max=604800)
        ),
        probatio.Optional("use_weather"): bool,
    },
    extra=probatio.PREVENT_EXTRA,
)

START_ZONE_SCHEMA = probatio.Schema(
    {
        probatio.Required("zone_id"): cv.string,
        probatio.Optional("duration_s"): probatio.All(
            probatio.Coerce(float), probatio.Range(min=0.0001, max=604800)
        ),
        probatio.Optional("use_weather"): bool,
    },
    extra=probatio.PREVENT_EXTRA,
)

RUN_CONTROL_SCHEMA = probatio.Schema(
    {
        probatio.Optional("run_id"): cv.string,
    },
    extra=probatio.PREVENT_EXTRA,
)

TRIGGER_SCHEDULE_SCHEMA = probatio.Schema(
    {
        probatio.Required("schedule_id"): cv.string,
    },
    extra=probatio.PREVENT_EXTRA,
)


def _get_runtime(hass: HomeAssistant) -> IrrigateRuntime:
    entries = hass.config_entries.async_entries(DOMAIN)
    if len(entries) != 1:
        raise ServiceValidationError("Irrigate is not configured")
    data = getattr(entries[0], "runtime_data", None)
    runtime = getattr(data, "runtime", None)
    if runtime is None:
        raise ServiceValidationError("Irrigate runtime is not loaded")
    return runtime


async def _async_start_sequence(call: ServiceCall) -> ServiceResponse:
    runtime = _get_runtime(call.hass)
    return await runtime.async_start_sequence(
        call.data["sequence_id"],
        scale=call.data.get("scale"),
        duration_s=call.data.get("duration_s"),
        use_weather=bool(call.data.get("use_weather", False)),
    )


async def _async_start_zone(call: ServiceCall) -> ServiceResponse:
    runtime = _get_runtime(call.hass)
    return await runtime.async_start_zone(
        call.data["zone_id"],
        call.data.get("duration_s"),
        use_weather=bool(call.data.get("use_weather", False)),
    )


async def _async_pause_run(call: ServiceCall) -> ServiceResponse:
    runtime = _get_runtime(call.hass)
    return await runtime.async_pause_run(call.data.get("run_id"))


async def _async_resume_run(call: ServiceCall) -> ServiceResponse:
    runtime = _get_runtime(call.hass)
    return await runtime.async_resume_run(call.data.get("run_id"))


async def _async_cancel_run(call: ServiceCall) -> ServiceResponse:
    runtime = _get_runtime(call.hass)
    return await runtime.async_cancel_run(call.data.get("run_id"))


async def _async_trigger_schedule(call: ServiceCall) -> ServiceResponse:
    runtime = _get_runtime(call.hass)
    return await runtime.scheduler.async_trigger_now(call.data["schedule_id"])


@callback
def async_setup_services(hass: HomeAssistant) -> None:
    """Register the Irrigate services once."""
    if hass.data.get(DATA_SERVICES_REGISTERED):
        return
    for service, handler, schema in (
        (SERVICE_START_SEQUENCE, _async_start_sequence, START_SEQUENCE_SCHEMA),
        (SERVICE_START_ZONE, _async_start_zone, START_ZONE_SCHEMA),
        (SERVICE_PAUSE_RUN, _async_pause_run, RUN_CONTROL_SCHEMA),
        (SERVICE_RESUME_RUN, _async_resume_run, RUN_CONTROL_SCHEMA),
        (SERVICE_CANCEL_RUN, _async_cancel_run, RUN_CONTROL_SCHEMA),
        (
            SERVICE_TRIGGER_SCHEDULE,
            _async_trigger_schedule,
            TRIGGER_SCHEDULE_SCHEMA,
        ),
    ):
        hass.services.async_register(
            DOMAIN,
            service,
            handler,
            schema=schema,
            supports_response=SupportsResponse.OPTIONAL,
            job_type=HassJobType.Coroutinefunction,
        )
    hass.data[DATA_SERVICES_REGISTERED] = True


@callback
def async_unregister_services(hass: HomeAssistant) -> None:
    """Remove the Irrigate services when the integration is removed."""
    if not hass.data.pop(DATA_SERVICES_REGISTERED, None):
        return
    for service in (
        SERVICE_START_SEQUENCE,
        SERVICE_START_ZONE,
        SERVICE_PAUSE_RUN,
        SERVICE_RESUME_RUN,
        SERVICE_CANCEL_RUN,
        SERVICE_TRIGGER_SCHEDULE,
    ):
        hass.services.async_remove(DOMAIN, service)
