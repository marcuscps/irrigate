"""Tests for Irrigate weather and evapotranspiration calculations."""

from datetime import timedelta
import math
from typing import Any

from custom_components.irrigate.const import CONF_CONFIG, DOMAIN
from custom_components.irrigate.runtime import IrrigateRuntime
from custom_components.irrigate.schema import validate_config
from custom_components.irrigate.weather import (
    compute_zone_weather_targets,
    convert_precipitation_mm,
    convert_temperature_c,
    effective_rainfall_mm,
    extraterrestrial_radiation_mj,
    hargreaves_et0_mm,
)
from freezegun.api import FrozenDateTimeFactory
import pytest
from pytest_homeassistant.common import MockConfigEntry, async_fire_time_changed

from homeassistant.core import HomeAssistant, ServiceCall, SupportsResponse
from homeassistant.exceptions import HomeAssistantError

RUNTIME_SERVICES = (
    ("switch", "turn_on"),
    ("switch", "turn_off"),
    ("valve", "open_valve"),
    ("valve", "close_valve"),
    ("weather", "get_forecasts"),
)


def test_fao_radiation_and_hargreaves_et0() -> None:
    """FAO-56 radiation and Hargreaves formulas behave consistently."""
    ra = extraterrestrial_radiation_mj(0.0, 81)
    assert ra == pytest.approx(37.6, abs=0.4)
    et0 = hargreaves_et0_mm(25.0, 15.0, 0.0, 81)
    expected = 0.0023 * (ra / 2.45) * (20.0 + 17.8) * math.sqrt(10.0)
    assert et0 == pytest.approx(expected)
    assert hargreaves_et0_mm(20.0, 20.0, 52.0, 172) == 0.0
    with pytest.raises(ValueError, match="maximum temperature"):
        hargreaves_et0_mm(10.0, 20.0, 52.0, 172)
    with pytest.raises(ValueError, match="latitude"):
        extraterrestrial_radiation_mj(91.0, 172)
    with pytest.raises(ValueError, match="finite"):
        hargreaves_et0_mm(float("nan"), 10.0, 52.0, 172)


def test_unit_conversion_and_effective_rainfall() -> None:
    """Temperature and precipitation depths convert to metric units."""
    assert convert_temperature_c(68, "°F") == pytest.approx(20.0)
    assert convert_temperature_c(293.15, "K") == pytest.approx(20.0)
    assert convert_temperature_c("20", "°C") == pytest.approx(20.0)
    assert convert_temperature_c("bad", "°C") is None
    assert convert_temperature_c(20, "rankine") is None

    assert convert_precipitation_mm(3, "mm/day") == pytest.approx(3.0)
    assert convert_precipitation_mm(1, "in/d") == pytest.approx(25.4)
    assert convert_precipitation_mm(2, "mm") == pytest.approx(2.0)
    assert convert_precipitation_mm(-1, "mm") is None
    assert convert_precipitation_mm(1, "mm/h") is None

    assert effective_rainfall_mm(10, 0.8) == pytest.approx(8.0)
    assert effective_rainfall_mm(10, 1.5) == pytest.approx(10.0)
    assert effective_rainfall_mm(-5, 0.8) == 0.0


def test_zone_weather_targets_are_area_weighted_and_validate_geometry() -> None:
    """Zone ET runtimes use area-weighted targets and report missing inputs."""
    config = validate_config(
        {
            "areas": [
                {
                    "id": "a1",
                    "shape": {
                        "type": "rect",
                        "x": 0,
                        "y": 0,
                        "width": 10,
                        "height": 10,
                    },
                },
                {
                    "id": "a2",
                    "target_mm_per_day": 2,
                    "shape": {"type": "rect", "x": 0, "y": 0, "width": 5, "height": 5},
                },
            ],
            "zones": [
                {
                    "id": "z1",
                    "name": "Lawn",
                    "entity_id": "switch.z1",
                    "max_runtime_s": 1000,
                    "emitters": [
                        {
                            "type": "sector",
                            "flow_lpm": 6,
                            "area_id": "a1",
                            "position": [0, 0],
                            "radius": 1,
                        },
                        {
                            "type": "drip",
                            "flow_lpm": 4,
                            "area_id": "a2",
                            "position": [0, 0],
                        },
                    ],
                },
                {
                    "id": "z2",
                    "name": "Beds",
                    "entity_id": "switch.z2",
                    "flow_lpm": 5,
                },
            ],
        }
    )
    targets = compute_zone_weather_targets(
        config, et0_mm=4.0, effective_rain_mm_value=1.0
    )
    z1 = targets["z1"]
    assert z1["flow_lpm"] == pytest.approx(10.0)
    assert z1["area_m2"] == pytest.approx(125.0)
    assert z1["precip_mm_h"] == pytest.approx(4.8)
    assert z1["required_mm"] == pytest.approx(2.6)
    assert z1["duration_s"] == pytest.approx(1000.0)
    assert z1["error"] is None
    assert "area-weighted average" in z1["warning"]
    assert "capped at its maximum of 1000s" in z1["warning"]
    assert "calculated 1950s" in z1["warning"]

    z2 = targets["z2"]
    assert z2["duration_s"] is None
    assert "no linked area geometry" in z2["error"]
    assert z2["warning"] is None


async def register_services(hass: HomeAssistant) -> list[tuple[str, str, str]]:
    """Register recording runtime services; weather forecasts are stubbed."""
    calls: list[tuple[str, str, str]] = []

    async def _record(call: ServiceCall) -> None:
        calls.append((call.domain, call.service, call.data["entity_id"]))

    async def _forecast(call: ServiceCall) -> dict[str, Any]:
        calls.append(("weather", "get_forecasts", call.data["type"]))
        return {
            "weather.home": {
                "forecast": [
                    {
                        "datetime": "2027-06-21T00:00:00+00:00",
                        "temperature": 25,
                        "templow": 15,
                        "precipitation": 1,
                    }
                ]
            }
        }

    for domain, service in RUNTIME_SERVICES:
        if hass.services.has_service(domain, service):
            hass.services.async_remove(domain, service)
        handler = (
            _forecast if (domain, service) == ("weather", "get_forecasts") else _record
        )
        hass.services.async_register(
            domain,
            service,
            handler,
            supports_response=(
                SupportsResponse.ONLY
                if (domain, service) == ("weather", "get_forecasts")
                else SupportsResponse.NONE
            ),
        )
    return calls


async def setup_entry(
    hass: HomeAssistant,
    config: dict[str, Any],
    *,
    entities: tuple[tuple[str, str, dict[str, Any]], ...] = (),
) -> tuple[MockConfigEntry, list[tuple[str, str, str]], IrrigateRuntime]:
    """Set up an Irrigate entry with recording services."""
    calls = await register_services(hass)
    for entity_id, value, attributes in entities:
        hass.states.async_set(entity_id, value, attributes)
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="Irrigate",
        options={CONF_CONFIG: config},
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    calls.clear()
    return entry, calls, entry.runtime_data.runtime


def weather_config(
    *,
    schedule: dict[str, Any] | None = None,
    include_rainfall: bool = True,
    weather_entity: str | None = None,
) -> dict[str, Any]:
    """Return a config with geometry linked to one zone."""
    raw: dict[str, Any] = {
        "areas": [
            {
                "id": "lawn",
                "name": "Lawn area",
                "shape": {"type": "rect", "x": 0, "y": 0, "width": 10, "height": 10},
            }
        ],
        "zones": [
            {
                "id": "z1",
                "name": "Lawn",
                "entity_id": "switch.zone_1",
                "emitters": [
                    {
                        "type": "drip",
                        "flow_lpm": 10,
                        "area_id": "lawn",
                        "position": [0, 0],
                    }
                ],
            }
        ],
        "sequences": [
            {
                "id": "seq",
                "name": "Morning",
                "root": {
                    "kind": "zone",
                    "zone_id": "z1",
                    "duration_s": 300,
                },
            }
        ],
        "weather": {
            "enabled": True,
            "weather_entity": weather_entity,
            "reference_et_entity": "sensor.et0",
            "min_temperature_entity": None,
            "max_temperature_entity": None,
            "rainfall_entity": "sensor.rain" if include_rainfall else None,
            "rainfall_effectiveness": 0.8,
        },
    }
    if schedule is not None:
        raw["schedules"] = [schedule]
    return validate_config(raw)


async def test_weather_snapshot_uses_sensor_precedence_and_forecast(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
) -> None:
    """Weather status uses forecast Hargreaves ET and falls back to forecast rain."""
    freezer.move_to("2027-06-21T06:00:00+00:00")
    hass.config.latitude = 52.0
    config = weather_config(weather_entity="weather.home")
    _entry, calls, runtime = await setup_entry(
        hass,
        config,
        entities=(
            (
                "weather.home",
                "sunny",
                {"temperature_unit": "°C", "precipitation_unit": "mm"},
            ),
            ("sensor.et0", "unknown", {"unit_of_measurement": "mm/day"}),
            ("sensor.rain", "unknown", {"unit_of_measurement": "mm"}),
        ),
    )

    status = await runtime.async_status_payload()
    weather = status["weather"]
    assert weather["available"] is True
    assert weather["method"] == "hargreaves"
    assert weather["inputs"]["temperature_max_c"] == 25.0
    assert weather["inputs"]["temperature_min_c"] == 15.0
    assert weather["inputs"]["temperature_mean_c"] == 20.0
    assert weather["et0_mm"] == pytest.approx(
        hargreaves_et0_mm(25.0, 15.0, 52.0, 172), abs=0.001
    )
    assert weather["rainfall_source"] == "forecast"
    assert weather["rainfall_mm"] == 1.0
    assert weather["effective_rain_mm"] == pytest.approx(0.8)
    assert weather["zones"]["z1"]["duration_s"] is not None
    assert weather["zones"]["z1"]["duration_s"] > 0
    assert calls == [("weather", "get_forecasts", "daily")]

    hass.states.async_set("sensor.et0", "3", {"unit_of_measurement": "mm/day"})
    hass.states.async_set("sensor.rain", "2", {"unit_of_measurement": "mm"})
    weather = (await runtime.async_status_payload())["weather"]
    assert weather["method"] == "reference_et_sensor"
    assert weather["et0_mm"] == 3.0
    assert weather["rainfall_source"] == "sensor"
    assert weather["rainfall_mm"] == 2.0
    assert weather["effective_rain_mm"] == pytest.approx(1.6)
    assert weather["zones"]["z1"]["duration_s"] == pytest.approx(
        (3.0 - 1.6) / 6.0 * 3600.0, abs=0.01
    )
    assert calls == [("weather", "get_forecasts", "daily")]


async def test_weather_disabled_reports_unavailable_zones(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
) -> None:
    """Disabled weather calculations return a clear error for every zone."""
    freezer.move_to("2027-06-21T06:00:00+00:00")
    config = weather_config()
    config["weather"]["enabled"] = False
    _entry, _calls, runtime = await setup_entry(hass, config)
    weather = (await runtime.async_status_payload())["weather"]
    assert weather["available"] is False
    assert weather["enabled"] is False
    assert "disabled" in weather["error"]
    assert weather["zones"]["z1"]["duration_s"] is None
    assert "disabled" in weather["zones"]["z1"]["error"]


async def test_sequence_and_zone_weather_runs(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
) -> None:
    """Saved sequence and ad-hoc zone runs can derive durations from ET."""
    freezer.move_to("2027-06-21T06:00:00+00:00")
    config = weather_config()
    _entry, calls, _runtime = await setup_entry(
        hass,
        config,
        entities=(
            ("switch.zone_1", "off", {}),
            ("sensor.et0", "3", {"unit_of_measurement": "mm/day"}),
            ("sensor.rain", "1", {"unit_of_measurement": "mm"}),
        ),
    )

    response = await hass.services.async_call(
        DOMAIN,
        "start_sequence",
        {"sequence_id": "seq", "use_weather": True},
        blocking=True,
        return_response=True,
    )
    assert response is not None
    run = response["run"]
    assert run["mode"] == "weather"
    assert run["total_s"] == pytest.approx(1320.0)
    assert run["planned_duration_s"] == pytest.approx(1320.0)
    await hass.async_block_till_done()
    assert calls == [("switch", "turn_on", "switch.zone_1")]

    calls.clear()
    await hass.services.async_call(
        DOMAIN, "cancel_run", {"run_id": run["run_id"]}, blocking=True
    )
    assert calls == [("switch", "turn_off", "switch.zone_1")]

    calls.clear()
    zone_response = await hass.services.async_call(
        DOMAIN,
        "start_zone",
        {"zone_id": "z1", "use_weather": True},
        blocking=True,
        return_response=True,
    )
    assert zone_response is not None
    zone_run = zone_response["run"]
    assert zone_run["kind"] == "zone"
    assert zone_run["mode"] == "weather"
    assert zone_run["total_s"] == pytest.approx(1320.0)
    assert _runtime.status_payload()["active_runs"][0]["run_id"] == zone_run["run_id"]


async def test_weather_run_with_sufficient_rain_is_rejected(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
) -> None:
    """A zone with zero ET demand is not opened."""
    freezer.move_to("2027-06-21T06:00:00+00:00")
    config = weather_config()
    await setup_entry(
        hass,
        config,
        entities=(
            ("switch.zone_1", "off", {}),
            ("sensor.et0", "3", {"unit_of_measurement": "mm/day"}),
            ("sensor.rain", "10", {"unit_of_measurement": "mm"}),
        ),
    )
    with pytest.raises(HomeAssistantError, match="No irrigation needed"):
        await hass.services.async_call(
            DOMAIN,
            "start_zone",
            {"zone_id": "z1", "use_weather": True},
            blocking=True,
        )


async def test_weather_run_requires_geometry(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
) -> None:
    """A weather run fails clearly when a zone lacks area geometry."""
    freezer.move_to("2027-06-21T06:00:00+00:00")
    config = weather_config()
    config["zones"][0]["emitters"] = []
    config["zones"][0]["flow_lpm"] = 10
    await setup_entry(
        hass,
        config,
        entities=(
            ("switch.zone_1", "off", {}),
            ("sensor.et0", "3", {"unit_of_measurement": "mm/day"}),
            ("sensor.rain", "0", {"unit_of_measurement": "mm"}),
        ),
    )
    with pytest.raises(HomeAssistantError, match="no linked area geometry"):
        await hass.services.async_call(
            DOMAIN,
            "start_zone",
            {"zone_id": "z1", "use_weather": True},
            blocking=True,
        )


async def test_et_schedule_finish_anchor_and_trigger(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
) -> None:
    """An ET runtime policy timer starts a run with ET-derived durations."""
    await hass.config.async_set_time_zone("UTC")
    freezer.move_to("2027-01-02T05:00:00+00:00")
    config = weather_config(
        schedule={
            "id": "et_morning",
            "name": "ET morning",
            "sequence_id": "seq",
            "when": {"type": "time", "time": "06:00"},
            "anchor": "finish",
            "runtime": {"type": "et"},
        }
    )
    entry, calls, runtime = await setup_entry(
        hass,
        config,
        entities=(
            ("switch.zone_1", "off", {}),
            ("sensor.et0", "3", {"unit_of_measurement": "mm/day"}),
            ("sensor.rain", "1", {"unit_of_measurement": "mm"}),
        ),
    )
    assert entry.runtime_data.runtime is runtime
    status = runtime.scheduler.schedule_sensor_state("et_morning")
    assert status["attributes"]["next_run"] == "2027-01-02T05:38:00+00:00"

    freezer.move_to("2027-01-02T05:38:00+00:00")
    async_fire_time_changed(hass)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert calls == [("switch", "turn_on", "switch.zone_1")]
    run = runtime.status_payload()["active_runs"][0]
    assert run["sequence_id"] == "seq"
    assert run["mode"] == "weather"
    assert run["total_s"] == pytest.approx(1320.0)


async def test_weather_runtime_is_capped_at_zone_maximum(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
) -> None:
    """Weather-derived zone and sequence runtimes are capped at max_runtime_s."""
    freezer.move_to("2027-06-21T06:00:00+00:00")
    config = weather_config()
    config["zones"][0]["max_runtime_s"] = 600
    _entry, calls, _runtime = await setup_entry(
        hass,
        config,
        entities=(
            ("switch.zone_1", "off", {}),
            ("sensor.et0", "3", {"unit_of_measurement": "mm/day"}),
            ("sensor.rain", "1", {"unit_of_measurement": "mm"}),
        ),
    )
    weather = (await _runtime.async_status_payload())["weather"]
    zone_weather = weather["zones"]["z1"]
    assert zone_weather["required_mm"] == pytest.approx(2.2)
    assert zone_weather["duration_s"] == pytest.approx(600.0)
    assert "capped at its maximum of 600s" in zone_weather["warning"]

    response = await hass.services.async_call(
        DOMAIN,
        "start_zone",
        {"zone_id": "z1", "use_weather": True},
        blocking=True,
        return_response=True,
    )
    assert response is not None
    assert response["run"]["total_s"] == pytest.approx(600.0)
    assert "capped at its maximum of 600s" in " ".join(response["warnings"])
    await hass.async_block_till_done()
    assert calls == [("switch", "turn_on", "switch.zone_1")]

    calls.clear()
    await hass.services.async_call(
        DOMAIN, "cancel_run", {"run_id": response["run"]["run_id"]}, blocking=True
    )
    calls.clear()
    sequence_response = await hass.services.async_call(
        DOMAIN,
        "start_sequence",
        {"sequence_id": "seq", "use_weather": True},
        blocking=True,
        return_response=True,
    )
    assert sequence_response is not None
    assert sequence_response["run"]["total_s"] == pytest.approx(600.0)
    await hass.async_block_till_done()
    assert calls == [("switch", "turn_on", "switch.zone_1")]


async def test_weather_forecast_cache_expires(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
) -> None:
    """Daily forecasts are cached for a short interval and then refetched."""
    freezer.move_to("2027-06-21T06:00:00+00:00")
    config = weather_config(weather_entity="weather.home")
    _entry, calls, runtime = await setup_entry(
        hass,
        config,
        entities=(
            (
                "weather.home",
                "sunny",
                {"temperature_unit": "°C", "precipitation_unit": "mm"},
            ),
            ("sensor.et0", "3", {"unit_of_measurement": "mm/day"}),
            ("sensor.rain", "0", {"unit_of_measurement": "mm"}),
        ),
    )
    await runtime.async_status_payload()
    assert calls == [("weather", "get_forecasts", "daily")]
    await runtime.async_status_payload()
    assert calls == [("weather", "get_forecasts", "daily")]
    freezer.tick(timedelta(minutes=16))
    await runtime.async_status_payload()
    assert calls == [
        ("weather", "get_forecasts", "daily"),
        ("weather", "get_forecasts", "daily"),
    ]
