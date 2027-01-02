"""Tests for the Irrigate schedule execution engine."""

from datetime import date, timedelta
from typing import Any

from custom_components.irrigate.const import (
    CONF_CONFIG,
    DOMAIN,
    EVENT_SCHEDULE_TRIGGERED,
)
from custom_components.irrigate.schema import validate_config
from freezegun.api import FrozenDateTimeFactory
import pytest
from pytest_homeassistant.common import MockConfigEntry, async_fire_time_changed

from homeassistant.core import Event, HomeAssistant, ServiceCall
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.sun import get_astral_event_date

RUNTIME_SERVICES = (
    ("switch", "turn_on"),
    ("switch", "turn_off"),
)


async def setup_entry(
    hass: HomeAssistant,
    config: dict[str, Any],
    *,
    entities: tuple[str, ...] = (),
) -> tuple[MockConfigEntry, list[tuple[str, str, str]]]:
    """Set up an Irrigate entry with recording switch services."""
    calls: list[tuple[str, str, str]] = []

    async def _record(call: ServiceCall) -> None:
        calls.append((call.domain, call.service, call.data["entity_id"]))

    for domain, service in RUNTIME_SERVICES:
        if hass.services.has_service(domain, service):
            hass.services.async_remove(domain, service)
        hass.services.async_register(domain, service, _record)
    for entity_id in entities:
        hass.states.async_set(entity_id, "off")
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="Irrigate",
        options={CONF_CONFIG: config},
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    calls.clear()
    return entry, calls


def schedule_config(
    schedules: list[dict[str, Any]],
    *,
    sequence_duration_s: float = 60,
    postamble_s: float | None = None,
) -> dict[str, Any]:
    """Build a one-zone configuration with the given schedules."""
    raw: dict[str, Any] = {
        "zones": [
            {
                "id": "z1",
                "name": "Lawn",
                "entity_id": "switch.zone_1",
                "controller_id": "c1",
                "flow_lpm": 2,
            }
        ],
        "controllers": [{"id": "c1"}],
        "sequences": [
            {
                "id": "seq",
                "name": "Morning",
                "root": {
                    "kind": "zone",
                    "zone": "z1",
                    "duration_s": sequence_duration_s,
                },
            }
        ],
        "schedules": schedules,
    }
    if postamble_s is not None:
        raw["controllers"][0]["master_valve"] = "switch.master"
        raw["controllers"][0]["postamble_s"] = postamble_s
    return validate_config(raw)


def schedule_sensor_id(hass: HomeAssistant, runtime: Any, schedule_id: str) -> str:
    """Return the entity id of a schedule sensor."""
    registry = er.async_get(hass)
    entity_id = registry.async_get_entity_id(
        "sensor", DOMAIN, f"{runtime.entry.entry_id}_schedule_{schedule_id}"
    )
    assert entity_id is not None
    return entity_id


async def test_time_schedule_triggers_and_schedule_sensor(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
) -> None:
    """A local time schedule starts a run and exposes next and last run details."""
    await hass.config.async_set_time_zone("UTC")
    freezer.move_to("2027-01-02T05:00:00+00:00")
    config = schedule_config(
        [
            {
                "id": "morning",
                "name": "Morning schedule",
                "sequence_id": "seq",
                "when": {"type": "time", "time": "06:00"},
            }
        ]
    )
    entry, calls = await setup_entry(hass, config, entities=("switch.zone_1",))
    runtime = entry.runtime_data.runtime
    entity_id = schedule_sensor_id(hass, runtime, "morning")

    state = hass.states.get(entity_id)
    assert state is not None
    assert state.state == "scheduled"
    assert state.attributes["next_run"] == "2027-01-02T06:00:00+00:00"
    assert state.attributes["enabled"] is True
    assert state.attributes["sequence_id"] == "seq"
    assert calls == []

    freezer.move_to("2027-01-02T06:00:00+00:00")
    async_fire_time_changed(hass)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert calls == [("switch", "turn_on", "switch.zone_1")]
    status = runtime.status_payload()
    assert len(status["active_runs"]) == 1
    assert status["active_runs"][0]["sequence_id"] == "seq"
    assert status["active_runs"][0]["total_s"] == 60.0

    state = hass.states.get(entity_id)
    assert state is not None
    assert state.state == "running"
    assert state.attributes["last_result"] == "started"
    assert state.attributes["last_triggered_at"] == "2027-01-02T06:00:00+00:00"
    assert state.attributes["last_run_status"] == "running"
    assert state.attributes["next_run"] == "2027-01-03T06:00:00+00:00"

    calls.clear()
    freezer.tick(timedelta(seconds=60))
    async_fire_time_changed(hass)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert calls == [("switch", "turn_off", "switch.zone_1")]
    state = hass.states.get(entity_id)
    assert state is not None
    assert state.state == "scheduled"
    assert state.attributes["last_run_status"] == "completed"


@pytest.mark.parametrize(
    ("runtime_policy", "expected_total", "expected_scale", "expected_mode"),
    [
        pytest.param({"type": "fixed"}, 60.0, 1.0, "fixed", id="fixed"),
        pytest.param({"type": "scale", "factor": 2}, 120.0, 2.0, "scale", id="scale"),
        pytest.param(
            {"type": "duration", "duration_s": 30},
            30.0,
            0.5,
            "duration",
            id="duration",
        ),
    ],
)
async def test_schedule_runtime_policy(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
    runtime_policy: dict[str, Any],
    expected_total: float,
    expected_scale: float,
    expected_mode: str,
) -> None:
    """Scheduled runs apply fixed, scale and total-duration runtime policies."""
    await hass.config.async_set_time_zone("UTC")
    freezer.move_to("2027-01-02T05:00:00+00:00")
    config = schedule_config(
        [
            {
                "id": "sched",
                "sequence_id": "seq",
                "when": {"type": "time", "time": "06:00"},
                "runtime": runtime_policy,
            }
        ]
    )
    entry, _calls = await setup_entry(hass, config, entities=("switch.zone_1",))
    runtime = entry.runtime_data.runtime

    freezer.move_to("2027-01-02T06:00:00+00:00")
    async_fire_time_changed(hass)
    await hass.async_block_till_done(wait_background_tasks=True)
    run = runtime.status_payload()["active_runs"][0]
    assert run["sequence_id"] == "seq"
    assert run["total_s"] == expected_total
    assert run["scale"] == expected_scale
    assert run["mode"] == expected_mode
    await runtime.async_cancel_run()


async def test_sun_schedule_start_and_finish_anchors(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
) -> None:
    """Sunrise starts at its offset and sunset finish runs start earlier by runtime."""
    await hass.config.async_set_time_zone("UTC")
    freezer.move_to("2027-06-21T00:00:00+00:00")
    sunrise = get_astral_event_date(hass, "sunrise", date(2027, 6, 21))
    sunset = get_astral_event_date(hass, "sunset", date(2027, 6, 21))
    assert sunrise is not None
    assert sunset is not None
    sunrise_trigger = sunrise + timedelta(seconds=300)
    sunset_target = sunset - timedelta(seconds=600)
    sunset_trigger = sunset_target - timedelta(seconds=60)

    config = schedule_config(
        [
            {
                "id": "sunrise_start",
                "sequence_id": "seq",
                "when": {"type": "sun", "event": "sunrise", "offset_s": 300},
                "anchor": "start",
            },
            {
                "id": "sunset_finish",
                "sequence_id": "seq",
                "when": {"type": "sun", "event": "sunset", "offset_s": -600},
                "anchor": "finish",
            },
        ]
    )
    entry, calls = await setup_entry(hass, config, entities=("switch.zone_1",))
    runtime = entry.runtime_data.runtime
    sunrise_sensor = schedule_sensor_id(hass, runtime, "sunrise_start")
    sunset_sensor = schedule_sensor_id(hass, runtime, "sunset_finish")

    sunrise_state = hass.states.get(sunrise_sensor)
    sunset_state = hass.states.get(sunset_sensor)
    assert sunrise_state is not None
    assert sunset_state is not None
    assert sunrise_state.attributes["next_run"] == sunrise_trigger.isoformat()
    assert sunset_state.attributes["next_run"] == sunset_trigger.isoformat()

    freezer.move_to(sunrise_trigger)
    async_fire_time_changed(hass)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert calls == [("switch", "turn_on", "switch.zone_1")]
    run = runtime.status_payload()["active_runs"][0]
    assert run["sequence_id"] == "seq"
    assert run["started_at"] == sunrise_trigger.isoformat()

    calls.clear()
    freezer.move_to(sunrise_trigger + timedelta(seconds=60))
    async_fire_time_changed(hass)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert calls == [("switch", "turn_off", "switch.zone_1")]

    calls.clear()
    freezer.move_to(sunset_trigger)
    async_fire_time_changed(hass)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert calls == [("switch", "turn_on", "switch.zone_1")]
    run = runtime.status_payload()["active_runs"][0]
    assert run["sequence_id"] == "seq"
    assert run["started_at"] == sunset_trigger.isoformat()

    calls.clear()
    freezer.move_to(sunset_target)
    async_fire_time_changed(hass)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert calls == [("switch", "turn_off", "switch.zone_1")]
    history = runtime.history_payload(sequence_id="seq")["runs"]
    assert history[0]["started_at"] == sunset_trigger.isoformat()
    assert history[0]["ended_at"] == sunset_target.isoformat()
    assert history[0]["status"] == "completed"


async def test_finish_anchor_includes_controller_postamble(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
) -> None:
    """A finish anchor subtracts the full runtime including shared actuator tails."""
    await hass.config.async_set_time_zone("UTC")
    freezer.move_to("2027-01-02T05:00:00+00:00")
    config = schedule_config(
        [
            {
                "id": "finish",
                "sequence_id": "seq",
                "when": {"type": "time", "time": "06:00"},
                "anchor": "finish",
            }
        ],
        postamble_s=5,
    )
    entry, calls = await setup_entry(
        hass, config, entities=("switch.zone_1", "switch.master")
    )
    runtime = entry.runtime_data.runtime
    entity_id = schedule_sensor_id(hass, runtime, "finish")
    assert await runtime.async_sequence_run_total_s("seq") == 65.0
    state = hass.states.get(entity_id)
    assert state is not None
    assert state.attributes["next_run"] == "2027-01-02T05:58:55+00:00"

    freezer.move_to("2027-01-02T05:58:55+00:00")
    async_fire_time_changed(hass)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert calls == [
        ("switch", "turn_on", "switch.master"),
        ("switch", "turn_on", "switch.zone_1"),
    ]
    run = runtime.status_payload()["active_runs"][0]
    assert run["total_s"] == 65.0
    assert run["started_at"] == "2027-01-02T05:58:55+00:00"


async def test_schedule_month_weekday_filters_and_disabled(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
) -> None:
    """Month and weekday filters pick the next matching day; disabled stays off."""
    await hass.config.async_set_time_zone("UTC")
    freezer.move_to("2027-01-02T05:00:00+00:00")
    config = schedule_config(
        [
            {
                "id": "monday",
                "sequence_id": "seq",
                "when": {"type": "time", "time": "06:00"},
                "months": [1],
                "weekdays": [0],
            },
            {
                "id": "july",
                "sequence_id": "seq",
                "when": {"type": "time", "time": "06:00"},
                "months": [7],
            },
            {
                "id": "disabled",
                "sequence_id": "seq",
                "when": {"type": "time", "time": "07:00"},
                "enabled": False,
            },
        ]
    )
    entry, calls = await setup_entry(hass, config, entities=("switch.zone_1",))
    runtime = entry.runtime_data.runtime
    monday_sensor = schedule_sensor_id(hass, runtime, "monday")
    july_sensor = schedule_sensor_id(hass, runtime, "july")
    disabled_sensor = schedule_sensor_id(hass, runtime, "disabled")

    monday_state = hass.states.get(monday_sensor)
    july_state = hass.states.get(july_sensor)
    disabled_state = hass.states.get(disabled_sensor)
    assert monday_state is not None
    assert july_state is not None
    assert disabled_state is not None
    assert monday_state.state == "scheduled"
    assert monday_state.attributes["next_run"] == "2027-01-04T06:00:00+00:00"
    assert july_state.attributes["next_run"] == "2027-07-01T06:00:00+00:00"
    assert disabled_state.state == "disabled"
    assert disabled_state.attributes["next_run"] is None

    freezer.move_to("2027-01-02T06:00:00+00:00")
    async_fire_time_changed(hass)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert calls == []

    freezer.move_to("2027-01-02T07:00:00+00:00")
    async_fire_time_changed(hass)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert calls == []

    freezer.move_to("2027-01-04T06:00:00+00:00")
    async_fire_time_changed(hass)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert calls == [("switch", "turn_on", "switch.zone_1")]
    assert runtime.status_payload()["active_runs"][0]["sequence_id"] == "seq"


async def test_schedule_failure_records_error_and_rearms(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
) -> None:
    """A failed trigger records the error and still schedules the next occurrence."""
    await hass.config.async_set_time_zone("UTC")
    freezer.move_to("2027-01-02T05:00:00+00:00")
    config = schedule_config(
        [
            {
                "id": "broken",
                "sequence_id": "seq",
                "when": {"type": "time", "time": "06:00"},
            }
        ]
    )
    entry, calls = await setup_entry(hass, config, entities=())
    runtime = entry.runtime_data.runtime
    entity_id = schedule_sensor_id(hass, runtime, "broken")
    fired: list[Event] = []
    hass.bus.async_listen(EVENT_SCHEDULE_TRIGGERED, fired.append)

    freezer.move_to("2027-01-02T06:00:00+00:00")
    async_fire_time_changed(hass)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert calls == []
    state = hass.states.get(entity_id)
    assert state is not None
    assert state.state == "scheduled"
    assert state.attributes["last_result"] == "failed"
    assert "does not exist" in state.attributes["last_error"]
    assert state.attributes["last_run_id"] is None
    assert state.attributes["next_run"] == "2027-01-03T06:00:00+00:00"
    assert len(fired) == 1
    assert fired[0].data["result"] == "failed"
    assert fired[0].data["schedule_id"] == "broken"


async def test_trigger_schedule_service(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
) -> None:
    """The trigger_schedule service runs immediately without moving the timer."""
    await hass.config.async_set_time_zone("UTC")
    freezer.move_to("2027-01-02T05:00:00+00:00")
    config = schedule_config(
        [
            {
                "id": "sched",
                "sequence_id": "seq",
                "when": {"type": "time", "time": "06:00"},
                "runtime": {"type": "scale", "factor": 2},
            }
        ]
    )
    entry, calls = await setup_entry(hass, config, entities=("switch.zone_1",))
    runtime = entry.runtime_data.runtime
    entity_id = schedule_sensor_id(hass, runtime, "sched")

    response = await hass.services.async_call(
        DOMAIN,
        "trigger_schedule",
        {"schedule_id": "sched"},
        blocking=True,
        return_response=True,
    )
    assert response is not None
    assert response["run"]["sequence_id"] == "seq"
    assert response["run"]["total_s"] == 120.0
    assert calls == [("switch", "turn_on", "switch.zone_1")]
    state = hass.states.get(entity_id)
    assert state is not None
    assert state.state == "running"
    assert state.attributes["last_result"] == "started"
    assert state.attributes["next_run"] == "2027-01-02T06:00:00+00:00"


async def test_config_update_reschedules_schedules_and_sensors(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
) -> None:
    """Updating config replaces timers and adds and removes schedule sensors."""
    await hass.config.async_set_time_zone("UTC")
    freezer.move_to("2027-01-02T05:00:00+00:00")
    original = schedule_config(
        [
            {
                "id": "morning",
                "sequence_id": "seq",
                "when": {"type": "time", "time": "06:00"},
            }
        ]
    )
    entry, calls = await setup_entry(hass, original, entities=("switch.zone_1",))
    runtime = entry.runtime_data.runtime
    morning_sensor = schedule_sensor_id(hass, runtime, "morning")

    updated = schedule_config(
        [
            {
                "id": "evening",
                "sequence_id": "seq",
                "when": {"type": "time", "time": "18:00"},
            }
        ]
    )
    entry.runtime_data.config = updated
    await runtime.async_update_config(updated)
    await hass.async_block_till_done(wait_background_tasks=True)

    registry = er.async_get(hass)
    assert registry.async_get(morning_sensor) is None
    evening_sensor = schedule_sensor_id(hass, runtime, "evening")
    state = hass.states.get(evening_sensor)
    assert state is not None
    assert state.state == "scheduled"
    assert state.attributes["next_run"] == "2027-01-02T18:00:00+00:00"

    freezer.move_to("2027-01-02T06:00:00+00:00")
    async_fire_time_changed(hass)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert calls == []

    freezer.move_to("2027-01-02T18:00:00+00:00")
    async_fire_time_changed(hass)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert calls == [("switch", "turn_on", "switch.zone_1")]
    assert runtime.status_payload()["active_runs"][0]["sequence_id"] == "seq"


async def test_missed_occurrence_at_startup_is_skipped(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
) -> None:
    """An occurrence already elapsed before setup is not caught up."""
    await hass.config.async_set_time_zone("UTC")
    freezer.move_to("2027-01-02T06:00:01+00:00")
    config = schedule_config(
        [
            {
                "id": "morning",
                "sequence_id": "seq",
                "when": {"type": "time", "time": "06:00"},
            }
        ]
    )
    entry, calls = await setup_entry(hass, config, entities=("switch.zone_1",))
    runtime = entry.runtime_data.runtime
    assert calls == []
    state = runtime.scheduler.schedule_sensor_state("morning")
    assert state["state"] == "scheduled"
    assert state["attributes"]["next_run"] == "2027-01-03T06:00:00+00:00"
