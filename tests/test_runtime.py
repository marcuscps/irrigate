"""Tests for the Irrigate runtime engine, services, sensors and websocket API."""

from datetime import timedelta
from typing import Any

from custom_components.irrigate.const import CONF_CONFIG, DOMAIN
from custom_components.irrigate.schema import empty_config, validate_config
from freezegun.api import FrozenDateTimeFactory
import pytest
from pytest_homeassistant.common import MockConfigEntry, async_fire_time_changed
from pytest_homeassistant.typing import WebSocketGenerator

from homeassistant.const import EVENT_HOMEASSISTANT_STOP
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import entity_registry as er

RUNTIME_SERVICES = (
    ("switch", "turn_on"),
    ("switch", "turn_off"),
    ("valve", "open_valve"),
    ("valve", "close_valve"),
)


async def register_services(
    hass: HomeAssistant,
) -> list[tuple[str, str, str]]:
    """Register recording actuator services and return the call log."""
    calls: list[tuple[str, str, str]] = []

    async def _record(call: ServiceCall) -> None:
        calls.append((call.domain, call.service, call.data["entity_id"]))

    for domain, service in RUNTIME_SERVICES:
        if hass.services.has_service(domain, service):
            hass.services.async_remove(domain, service)
        hass.services.async_register(domain, service, _record)
    return calls


async def setup_entry(
    hass: HomeAssistant,
    config: dict[str, Any] | None = None,
    *,
    entities: tuple[str, ...] = (),
    entry_id: str | None = None,
    clear_calls: bool = True,
) -> tuple[MockConfigEntry, list[tuple[str, str, str]]]:
    """Set up an Irrigate config entry with recording actuator services."""
    calls = await register_services(hass)
    for entity_id in entities:
        hass.states.async_set(entity_id, "off")
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="Irrigate",
        options={CONF_CONFIG: config if config is not None else empty_config()},
        entry_id=entry_id,
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    if clear_calls:
        calls.clear()
    return entry, calls


def sequence_config(*, include_pump: bool = True) -> dict[str, Any]:
    """Return a two-zone serial sequence with controller and pump."""
    raw: dict[str, Any] = {
        "zones": [
            {
                "id": "z1",
                "name": "Lawn",
                "entity_id": "valve.zone_1",
                "controller_id": "c1",
                "flow_lpm": 2,
            },
            {
                "id": "z2",
                "name": "Beds",
                "entity_id": "switch.zone_2",
                "controller_id": "c1",
                "flow_lpm": 3,
            },
        ],
        "controllers": [
            {
                "id": "c1",
                "name": "Main manifold",
                "master_valve": "valve.master",
                "supply_node": "pump1",
                "preamble_s": 2,
                "postamble_s": 3,
                "max_parallel_zones": 1,
            }
        ],
        "sequences": [
            {
                "id": "seq",
                "name": "Morning",
                "root": {
                    "kind": "serial",
                    "steps": [
                        {"kind": "zone", "zone_id": "z1", "duration_s": 10},
                        {"kind": "zone", "zone_id": "z2", "duration_s": 20},
                    ],
                },
            }
        ],
    }
    if include_pump:
        raw["hydraulics"] = {
            "nodes": [
                {
                    "id": "pump1",
                    "name": "Booster pump",
                    "kind": "pump",
                    "entity_id": "switch.pump",
                }
            ],
            "edges": [],
        }
    return validate_config(raw)


async def test_sequence_run_actuators_timing_and_history(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
) -> None:
    """A sequence opens pump, master and zone in order and records actual intervals."""
    freezer.move_to("2027-01-02T06:00:00+00:00")
    entry, calls = await setup_entry(
        hass,
        sequence_config(),
        entities=("valve.zone_1", "switch.zone_2", "valve.master", "switch.pump"),
    )
    runtime = entry.runtime_data.runtime

    response = await hass.services.async_call(
        DOMAIN,
        "start_sequence",
        {"sequence_id": "seq"},
        blocking=True,
        return_response=True,
    )
    assert response is not None
    run = response["run"]
    run_id = run["run_id"]
    assert run["state"] == "running"
    assert run["total_s"] == 33.0
    assert run["remaining_s"] == 33.0
    await hass.async_block_till_done()
    assert calls == [
        ("switch", "turn_on", "switch.pump"),
        ("valve", "open_valve", "valve.master"),
        ("valve", "open_valve", "valve.zone_1"),
    ]

    sensor_id = runtime.sequence_entity_id("seq")
    assert sensor_id is not None
    state = hass.states.get(sensor_id)
    assert state is not None
    assert state.state == "running"
    assert state.attributes["run_id"] == run_id
    assert state.attributes["active_zones"] == ["z1"]

    calls.clear()
    freezer.tick(timedelta(seconds=10))
    async_fire_time_changed(hass)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert calls == [
        ("valve", "close_valve", "valve.zone_1"),
        ("switch", "turn_on", "switch.zone_2"),
    ]
    state = hass.states.get(sensor_id)
    assert state is not None
    assert state.state == "running"
    assert state.attributes["active_zones"] == ["z2"]
    assert state.attributes["elapsed_s"] == 10.0
    assert state.attributes["remaining_s"] == 23.0

    calls.clear()
    freezer.tick(timedelta(seconds=20))
    async_fire_time_changed(hass)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert calls == [("switch", "turn_off", "switch.zone_2")]
    state = hass.states.get(sensor_id)
    assert state is not None
    assert state.state == "running"
    assert state.attributes["active_zones"] == []
    assert state.attributes["remaining_s"] == 3.0

    calls.clear()
    freezer.tick(timedelta(seconds=3))
    async_fire_time_changed(hass)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert calls == [
        ("valve", "close_valve", "valve.master"),
        ("switch", "turn_off", "switch.pump"),
    ]
    state = hass.states.get(sensor_id)
    assert state is not None
    assert state.state == "idle"
    assert state.attributes["last_run_status"] == "completed"
    assert state.attributes["last_run_volume_l"] == 1.33

    history = runtime.history_payload(sequence_id="seq")["runs"]
    assert len(history) == 1
    record = history[0]
    assert record["status"] == "completed"
    assert record["zone_intervals"] == [
        {"zone_id": "z1", "zone_name": "Lawn", "start_s": 0.0, "end_s": 10.0},
        {"zone_id": "z2", "zone_name": "Beds", "start_s": 10.0, "end_s": 30.0},
    ]
    assert record["pauses"] == []
    assert record["volume_l"] == 1.33


async def test_pause_resume_cancel_preserves_remaining_time(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
) -> None:
    """Pause closes valves, resume continues, and cancel closes and records."""
    freezer.move_to("2027-01-02T06:00:00+00:00")
    config = validate_config(
        {
            "zones": [
                {
                    "id": "z1",
                    "name": "Lawn",
                    "entity_id": "switch.zone_1",
                    "flow_lpm": 2,
                }
            ],
            "sequences": [
                {
                    "id": "seq",
                    "name": "Morning",
                    "root": {
                        "kind": "zone",
                        "zone": "z1",
                        "duration_s": 60,
                    },
                }
            ],
        }
    )
    entry, calls = await setup_entry(hass, config, entities=("switch.zone_1",))
    runtime = entry.runtime_data.runtime
    sensor_id = runtime.sequence_entity_id("seq")
    assert sensor_id is not None

    response = await hass.services.async_call(
        DOMAIN,
        "start_sequence",
        {"sequence_id": "seq"},
        blocking=True,
        return_response=True,
    )
    assert response is not None
    run_id = response["run"]["run_id"]
    await hass.async_block_till_done()
    calls.clear()

    freezer.tick(timedelta(seconds=10))
    paused = await hass.services.async_call(
        DOMAIN,
        "pause_run",
        {"run_id": run_id},
        blocking=True,
        return_response=True,
    )
    assert paused is not None
    assert paused["runs"][0]["state"] == "paused"
    assert paused["runs"][0]["elapsed_s"] == 10.0
    assert paused["runs"][0]["remaining_s"] == 50.0
    await hass.async_block_till_done()
    assert calls == [("switch", "turn_off", "switch.zone_1")]
    state = hass.states.get(sensor_id)
    assert state is not None
    assert state.state == "paused"
    assert state.attributes["active_zones"] == []

    calls.clear()
    freezer.tick(timedelta(seconds=30))
    async_fire_time_changed(hass)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert calls == []
    status = runtime.status_payload()["active_runs"]
    assert len(status) == 1
    assert status[0]["elapsed_s"] == 10.0
    assert status[0]["remaining_s"] == 50.0

    resumed = await hass.services.async_call(
        DOMAIN,
        "resume_run",
        {"run_id": run_id},
        blocking=True,
        return_response=True,
    )
    assert resumed is not None
    assert resumed["runs"][0]["state"] == "running"
    assert resumed["runs"][0]["remaining_s"] == 50.0
    await hass.async_block_till_done()
    assert calls == [("switch", "turn_on", "switch.zone_1")]
    state = hass.states.get(sensor_id)
    assert state is not None
    assert state.state == "running"

    calls.clear()
    freezer.tick(timedelta(seconds=50))
    async_fire_time_changed(hass)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert calls == [("switch", "turn_off", "switch.zone_1")]
    state = hass.states.get(sensor_id)
    assert state is not None
    assert state.state == "idle"
    record = runtime.history_payload()["runs"][0]
    assert record["status"] == "completed"
    assert record["active_duration_s"] == 60.0
    assert record["wall_duration_s"] == 90.0
    assert record["pauses"] == [{"start_s": 10.0, "end_s": 40.0}]
    assert record["zone_intervals"] == [
        {"zone_id": "z1", "zone_name": "Lawn", "start_s": 0.0, "end_s": 10.0},
        {"zone_id": "z1", "zone_name": "Lawn", "start_s": 40.0, "end_s": 90.0},
    ]
    assert record["volume_l"] == 2.0

    manual = await hass.services.async_call(
        DOMAIN,
        "start_zone",
        {"zone_id": "z1", "duration_s": 300},
        blocking=True,
        return_response=True,
    )
    assert manual is not None
    manual_run_id = manual["run"]["run_id"]
    calls.clear()
    freezer.tick(timedelta(seconds=30))
    cancelled = await hass.services.async_call(
        DOMAIN,
        "cancel_run",
        {"run_id": manual_run_id},
        blocking=True,
        return_response=True,
    )
    assert cancelled is not None
    assert cancelled["runs"][0]["status"] == "cancelled"
    await hass.async_block_till_done()
    assert calls == [("switch", "turn_off", "switch.zone_1")]
    records = runtime.history_payload()["runs"]
    assert records[0]["run_id"] == manual_run_id
    assert records[0]["status"] == "cancelled"
    assert records[0]["active_duration_s"] == 30.0


async def test_manual_run_validation_conflicts_and_measured_flow(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
) -> None:
    """Conflicts, controller limits, manual flags and flow units are enforced."""
    freezer.move_to("2027-01-02T06:00:00+00:00")
    config = validate_config(
        {
            "zones": [
                {
                    "id": "z1",
                    "name": "Lawn",
                    "entity_id": "switch.zone_1",
                    "flow_entity_id": "sensor.flow",
                    "flow_lpm": 4,
                    "controller_id": "c1",
                    "max_runtime_s": 120,
                },
                {
                    "id": "z2",
                    "name": "Beds",
                    "entity_id": "switch.zone_2",
                    "flow_lpm": 3,
                    "controller_id": "c1",
                    "allow_manual": False,
                },
            ],
            "controllers": [
                {
                    "id": "c1",
                    "name": "Main",
                    "max_parallel_zones": 1,
                }
            ],
            "sequences": [
                {
                    "id": "seq_z2",
                    "name": "Beds only",
                    "root": {"kind": "zone", "zone": "z2", "duration_s": 30},
                },
                {
                    "id": "seq_parallel",
                    "name": "Both",
                    "root": {
                        "kind": "parallel",
                        "steps": [
                            {"kind": "zone", "zone_id": "z1", "duration_s": 10},
                            {"kind": "zone", "zone_id": "z2", "duration_s": 10},
                        ],
                    },
                },
            ],
        }
    )
    entry, calls = await setup_entry(
        hass,
        config,
        entities=("switch.zone_1", "switch.zone_2", "sensor.flow"),
    )
    runtime = entry.runtime_data.runtime
    hass.states.async_set("sensor.flow", "120", {"unit_of_measurement": "L/h"})

    started = await hass.services.async_call(
        DOMAIN,
        "start_zone",
        {"zone_id": "z1", "duration_s": 120},
        blocking=True,
        return_response=True,
    )
    assert started is not None
    run_id = started["run"]["run_id"]
    assert started["run"]["flow_lpm"] == 4.0
    assert started["run"]["measured_flow_lpm"] == 2.0
    await hass.async_block_till_done()
    assert calls == [("switch", "turn_on", "switch.zone_1")]

    with pytest.raises(HomeAssistantError):
        await hass.services.async_call(
            DOMAIN,
            "start_zone",
            {"zone_id": "z1", "duration_s": 30},
            blocking=True,
        )
    with pytest.raises(HomeAssistantError):
        await hass.services.async_call(
            DOMAIN,
            "start_zone",
            {"zone_id": "z1", "duration_s": 121},
            blocking=True,
        )
    with pytest.raises(HomeAssistantError):
        await hass.services.async_call(
            DOMAIN,
            "start_zone",
            {"zone_id": "z2", "duration_s": 30},
            blocking=True,
        )
    with pytest.raises(HomeAssistantError):
        await hass.services.async_call(
            DOMAIN,
            "start_sequence",
            {"sequence_id": "seq_z2"},
            blocking=True,
        )

    calls.clear()
    freezer.tick(timedelta(seconds=30))
    status = runtime.status_payload()["active_runs"][0]
    assert status["volume_l"] == 2.0
    assert status["measured_flow_lpm"] == 2.0

    hass.states.async_set("sensor.flow", "unavailable")
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    status = runtime.status_payload()["active_runs"][0]
    assert status["measured_flow_lpm"] is None

    hass.states.async_set("sensor.flow", "0.5", {"unit_of_measurement": "m³/h"})
    await hass.async_block_till_done()
    status = runtime.status_payload()["active_runs"][0]
    assert status["measured_flow_lpm"] == 8.33

    await hass.services.async_call(
        DOMAIN,
        "cancel_run",
        {"run_id": run_id},
        blocking=True,
    )
    await hass.async_block_till_done()

    with pytest.raises(HomeAssistantError):
        await hass.services.async_call(
            DOMAIN,
            "start_sequence",
            {"sequence_id": "seq_parallel"},
            blocking=True,
        )

    response = await hass.services.async_call(
        DOMAIN,
        "start_sequence",
        {"sequence_id": "seq_z2"},
        blocking=True,
        return_response=True,
    )
    assert response is not None
    with pytest.raises(HomeAssistantError):
        await hass.services.async_call(
            DOMAIN,
            "start_sequence",
            {"sequence_id": "seq_z2"},
            blocking=True,
        )


async def test_startup_recovers_interrupted_runs_and_closes_actuators(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    freezer: FrozenDateTimeFactory,
) -> None:
    """A stored active run from a crash is interrupted and actuators are closed."""
    freezer.move_to("2027-01-02T06:00:15+00:00")
    entry_id = "crash-entry"
    store_key = f"{DOMAIN}.{entry_id}.runtime"
    hass_storage[store_key] = {
        "version": 1,
        "minor_version": 1,
        "key": store_key,
        "data": {
            "active_runs": [
                {
                    "run_id": "crashed-run",
                    "kind": "sequence",
                    "sequence_id": "seq",
                    "sequence_name": "Morning",
                    "zone_id": None,
                    "zone_name": None,
                    "started_at": "2027-01-02T06:00:00+00:00",
                    "plan_total_s": 60.0,
                    "total_s": 60.0,
                    "scale": 1.0,
                    "mode": "fixed",
                    "leaves": [
                        {
                            "zone_id": "z1",
                            "zone_name": "Lawn",
                            "start_s": 0.0,
                            "end_s": 60.0,
                            "duration_s": 60.0,
                        }
                    ],
                    "elapsed_s": 15.0,
                    "warnings": [],
                    "zone_intervals": [],
                    "pauses": [],
                    "volume_l": 0.0,
                    "flow_lpm": 2.0,
                    "error": None,
                    "actuator_entities": [
                        "switch.zone_1",
                        "valve.master",
                        "switch.pump",
                    ],
                }
            ],
            "history": [],
        },
    }
    entry, calls = await setup_entry(
        hass,
        sequence_config(),
        entities=("valve.zone_1", "switch.zone_2", "valve.master", "switch.pump"),
        entry_id=entry_id,
        clear_calls=False,
    )
    runtime = entry.runtime_data.runtime
    assert calls == [
        ("switch", "turn_off", "switch.zone_2"),
        ("valve", "close_valve", "valve.zone_1"),
        ("valve", "close_valve", "valve.master"),
        ("switch", "turn_off", "switch.pump"),
    ]
    assert runtime.status_payload()["active_runs"] == []
    records = runtime.history_payload()["runs"]
    assert len(records) == 1
    assert records[0]["run_id"] == "crashed-run"
    assert records[0]["status"] == "interrupted"
    assert records[0]["active_duration_s"] == 15.0
    sensor_id = runtime.sequence_entity_id("seq")
    assert sensor_id is not None
    state = hass.states.get(sensor_id)
    assert state is not None
    assert state.state == "idle"
    assert state.attributes["last_run_id"] == "crashed-run"
    assert state.attributes["last_run_status"] == "interrupted"
    assert hass_storage[store_key]["data"]["active_runs"] == []


async def test_hass_stop_interrupts_run_and_closes_in_order(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
) -> None:
    """Home Assistant stop marks active runs interrupted and closes actuators."""
    freezer.move_to("2027-01-02T06:00:00+00:00")
    entry, calls = await setup_entry(
        hass,
        sequence_config(),
        entities=("valve.zone_1", "switch.zone_2", "valve.master", "switch.pump"),
    )
    runtime = entry.runtime_data.runtime
    await hass.services.async_call(
        DOMAIN,
        "start_sequence",
        {"sequence_id": "seq"},
        blocking=True,
    )
    await hass.async_block_till_done()
    calls.clear()
    freezer.tick(timedelta(seconds=10))
    hass.bus.async_fire(EVENT_HOMEASSISTANT_STOP)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert calls == [
        ("valve", "close_valve", "valve.zone_1"),
        ("valve", "close_valve", "valve.master"),
        ("switch", "turn_off", "switch.pump"),
        ("switch", "turn_off", "switch.zone_2"),
        ("valve", "close_valve", "valve.zone_1"),
        ("valve", "close_valve", "valve.master"),
        ("switch", "turn_off", "switch.pump"),
    ]
    assert runtime.status_payload()["active_runs"] == []
    records = runtime.history_payload()["runs"]
    assert len(records) == 1
    assert records[0]["status"] == "interrupted"
    assert records[0]["active_duration_s"] == 10.0


async def test_websocket_runtime_controls_and_sensor_sync(
    hass: HomeAssistant,
    hass_ws_client: WebSocketGenerator,
) -> None:
    """Websocket runtime commands drive runs and config saves sync sensor entities."""
    entry, calls = await setup_entry(hass, empty_config())
    runtime = entry.runtime_data.runtime
    client = await hass_ws_client(hass)

    async def send(payload: dict[str, Any]) -> dict[str, Any]:
        await client.send_json_auto_id(payload)
        return await client.receive_json()

    status = await send({"type": "irrigate/runtime/status"})
    assert status["success"] is True
    assert status["result"]["active_runs"] == []
    assert status["result"]["sequences"] == {}

    config = sequence_config()
    for entity_id in ("valve.zone_1", "switch.zone_2", "valve.master", "switch.pump"):
        hass.states.async_set(entity_id, "off")
    saved = await send(
        {"type": "irrigate/config/save", "config": config, "entry_id": entry.entry_id}
    )
    assert saved["success"] is True
    await hass.async_block_till_done()
    sensor_id = runtime.sequence_entity_id("seq")
    assert sensor_id is not None
    state = hass.states.get(sensor_id)
    assert state is not None
    assert state.state == "idle"

    started = await send(
        {
            "type": "irrigate/runtime/start_sequence",
            "entry_id": entry.entry_id,
            "sequence_id": "seq",
        }
    )
    assert started["success"] is True
    run_id = started["result"]["run"]["run_id"]
    await hass.async_block_till_done()
    assert calls == [
        ("switch", "turn_on", "switch.pump"),
        ("valve", "open_valve", "valve.master"),
        ("valve", "open_valve", "valve.zone_1"),
    ]

    status = await send({"type": "irrigate/runtime/status"})
    assert status["result"]["active_runs"][0]["run_id"] == run_id
    assert status["result"]["sequences"]["seq"]["state"] == "running"
    assert status["result"]["sequences"]["seq"]["entity_id"] == sensor_id
    state = hass.states.get(sensor_id)
    assert state is not None
    assert state.state == "running"

    paused = await send(
        {"type": "irrigate/runtime/pause", "entry_id": entry.entry_id, "run_id": run_id}
    )
    assert paused["success"] is True
    assert paused["result"]["runs"][0]["state"] == "paused"
    assert hass.states.get(sensor_id).state == "paused"

    resumed = await send(
        {
            "type": "irrigate/runtime/resume",
            "entry_id": entry.entry_id,
            "run_id": run_id,
        }
    )
    assert resumed["success"] is True
    assert resumed["result"]["runs"][0]["state"] == "running"
    assert hass.states.get(sensor_id).state == "running"

    cancelled = await send(
        {
            "type": "irrigate/runtime/cancel",
            "entry_id": entry.entry_id,
            "run_id": run_id,
        }
    )
    assert cancelled["success"] is True
    assert cancelled["result"]["runs"][0]["status"] == "cancelled"
    await hass.async_block_till_done()
    assert hass.states.get(sensor_id).state == "idle"
    assert hass.states.get(sensor_id).attributes["last_run_status"] == "cancelled"

    history = await send(
        {"type": "irrigate/runtime/history", "entry_id": entry.entry_id, "limit": 5}
    )
    assert history["success"] is True
    assert len(history["result"]["runs"]) == 1
    assert history["result"]["runs"][0]["run_id"] == run_id

    missing = await send(
        {
            "type": "irrigate/runtime/start_sequence",
            "entry_id": entry.entry_id,
            "sequence_id": "missing",
        }
    )
    assert missing["success"] is False
    assert missing["error"]["code"] == "invalid_request"

    renamed_config = validate_config(
        {
            **config,
            "sequences": [
                {
                    **config["sequences"][0],
                    "name": "Morning renamed",
                }
            ],
        }
    )
    renamed = await send(
        {
            "type": "irrigate/config/save",
            "config": renamed_config,
            "entry_id": entry.entry_id,
        }
    )
    assert renamed["success"] is True
    await hass.async_block_till_done()
    state = hass.states.get(sensor_id)
    assert state is not None
    assert state.attributes["friendly_name"] == "Morning renamed"

    removed_config = validate_config({**renamed_config, "sequences": []})
    removed = await send(
        {
            "type": "irrigate/config/save",
            "config": removed_config,
            "entry_id": entry.entry_id,
        }
    )
    assert removed["success"] is True
    await hass.async_block_till_done()
    assert hass.states.get(sensor_id) is None
    registry = er.async_get(hass)
    assert (
        registry.async_get_entity_id("sensor", DOMAIN, f"{entry.entry_id}_seq") is None
    )


async def test_shared_controller_and_pump_are_reference_counted(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
) -> None:
    """Concurrent runs share the pump and master valve until the last releases."""
    freezer.move_to("2027-01-02T06:00:00+00:00")
    config = validate_config(
        {
            "zones": [
                {
                    "id": "z1",
                    "name": "Lawn",
                    "entity_id": "switch.zone_1",
                    "controller_id": "c1",
                },
                {
                    "id": "z2",
                    "name": "Beds",
                    "entity_id": "switch.zone_2",
                    "controller_id": "c1",
                },
            ],
            "controllers": [
                {
                    "id": "c1",
                    "name": "Main manifold",
                    "master_valve": "valve.master",
                    "supply_node": "pump1",
                    "preamble_s": 2,
                    "postamble_s": 3,
                }
            ],
            "hydraulics": {
                "nodes": [
                    {
                        "id": "pump1",
                        "name": "Booster pump",
                        "kind": "pump",
                        "entity_id": "switch.pump",
                    }
                ],
                "edges": [],
            },
        }
    )
    _entry, calls = await setup_entry(
        hass,
        config,
        entities=("switch.zone_1", "switch.zone_2", "valve.master", "switch.pump"),
    )

    first = await hass.services.async_call(
        DOMAIN,
        "start_zone",
        {"zone_id": "z1", "duration_s": 30},
        blocking=True,
        return_response=True,
    )
    second = await hass.services.async_call(
        DOMAIN,
        "start_zone",
        {"zone_id": "z2", "duration_s": 60},
        blocking=True,
        return_response=True,
    )
    assert first is not None
    assert second is not None
    assert first["run"]["total_s"] == 33.0
    assert second["run"]["total_s"] == 63.0
    await hass.async_block_till_done()
    assert calls == [
        ("switch", "turn_on", "switch.pump"),
        ("valve", "open_valve", "valve.master"),
        ("switch", "turn_on", "switch.zone_1"),
        ("switch", "turn_on", "switch.zone_2"),
    ]

    calls.clear()
    await hass.services.async_call(
        DOMAIN,
        "cancel_run",
        {"run_id": first["run"]["run_id"]},
        blocking=True,
    )
    await hass.async_block_till_done()
    assert calls == [("switch", "turn_off", "switch.zone_1")]

    calls.clear()
    await hass.services.async_call(
        DOMAIN,
        "cancel_run",
        {"run_id": second["run"]["run_id"]},
        blocking=True,
    )
    await hass.async_block_till_done()
    assert calls == [
        ("switch", "turn_off", "switch.zone_2"),
        ("valve", "close_valve", "valve.master"),
        ("switch", "turn_off", "switch.pump"),
    ]


async def test_runtime_websocket_requires_admin(
    hass: HomeAssistant,
    hass_ws_client: WebSocketGenerator,
    hass_read_only_access_token: str,
) -> None:
    """Non-admin users cannot query runtime status."""
    entry, _calls = await setup_entry(hass, empty_config())
    assert entry.runtime_data.runtime is not None
    client = await hass_ws_client(hass, access_token=hass_read_only_access_token)
    await client.send_json_auto_id({"type": "irrigate/runtime/status"})
    msg = await client.receive_json()
    assert msg["success"] is False
    assert msg["error"]["code"] == "unauthorized"
