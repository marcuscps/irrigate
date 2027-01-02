"""Runtime execution engine for Irrigate runs."""

import asyncio
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta
import logging
import math
from typing import Any, Literal
import uuid

from homeassistant.const import (
    EVENT_HOMEASSISTANT_STOP,
    STATE_UNAVAILABLE,
    STATE_UNKNOWN,
)
from homeassistant.core import CoreState, Event, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.event import (
    async_track_point_in_utc_time,
    async_track_state_change_event,
)
from homeassistant.helpers.start import async_at_started
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import (
    DOMAIN,
    EVENT_RUN_FINISHED,
    EVENT_RUN_STARTED,
    EVENT_RUN_STATE_CHANGED,
)
from .hydraulics import zone_flow_lpm
from .planner import analyze_plan, build_plan
from .scheduler import IrrigateScheduler
from .schema import config_warnings
from .weather import IrrigateWeather

_LOGGER = logging.getLogger(__name__)

_EPSILON = 1e-6
_MAX_HISTORY = 100
_STORE_VERSION = 1

RunState = Literal["running", "paused"]
RunKind = Literal["sequence", "zone"]


@dataclass(slots=True)
class ZoneRuntimeInfo:
    """Snapshot of a zone used by an active run."""

    id: str
    name: str
    entity_id: str
    controller_id: str | None
    flow_lpm: float | None
    flow_entity_id: str | None
    max_runtime_s: float | None
    allow_manual: bool


@dataclass(slots=True)
class ActiveRun:
    """An executing or paused run."""

    run_id: str
    kind: RunKind
    sequence_id: str | None
    sequence_name: str | None
    zone_id: str | None
    zone_name: str | None
    leaves: list[dict[str, Any]]
    zones: dict[str, ZoneRuntimeInfo]
    shared_intervals: dict[str, list[tuple[float, float]]]
    pump_entities: set[str]
    plan_total_s: float
    total_s: float
    scale: float | None
    mode: str
    warnings: list[str]
    started_at: datetime
    anchor_wall: datetime
    anchor_virtual: float = 0.0
    paused_virtual: float | None = None
    pause_started_wall: datetime | None = None
    state: RunState = "running"
    acquired: set[str] = field(default_factory=set)
    open_zones: set[str] = field(default_factory=set)
    zone_open_since: dict[str, datetime] = field(default_factory=dict)
    zone_intervals: list[dict[str, Any]] = field(default_factory=list)
    pauses: list[dict[str, Any]] = field(default_factory=list)
    completed_volume_l: float = 0.0
    peak_flow_lpm: float | None = None
    timer_unsub: Callable[[], None] | None = None
    timer_generation: int = 0
    error: str | None = None


class ActuatorController:
    """Shared, reference-counted actuator control for valves, masters and pumps."""

    def __init__(self, hass: HomeAssistant) -> None:
        """Initialize the actuator controller."""
        self.hass = hass
        self._demand: dict[str, int] = {}
        self._open: set[str] = set()
        self._lock = asyncio.Lock()

    @staticmethod
    def service_for(entity_id: str, turn_on: bool) -> tuple[str, str]:
        """Return the domain and service used to switch an entity."""
        domain = entity_id.split(".", 1)[0]
        if domain == "valve":
            return domain, "open_valve" if turn_on else "close_valve"
        return domain, "turn_on" if turn_on else "turn_off"

    async def _async_call(self, entity_id: str, turn_on: bool) -> None:
        domain, service = self.service_for(entity_id, turn_on)
        if not self.hass.services.has_service(domain, service):
            raise HomeAssistantError(
                f"Service {domain}.{service} is not available to control {entity_id}"
            )
        await self.hass.services.async_call(
            domain,
            service,
            {"entity_id": entity_id},
            blocking=True,
        )

    async def async_acquire(self, entity_id: str) -> None:
        """Acquire a device, opening it when it has no other users."""
        async with self._lock:
            count = self._demand.get(entity_id, 0)
            if count == 0:
                await self._async_call(entity_id, True)
                self._open.add(entity_id)
            self._demand[entity_id] = count + 1

    async def async_release(
        self, entity_id: str, *, raise_on_error: bool = True
    ) -> None:
        """Release a device, closing it when its last user releases it."""
        async with self._lock:
            count = self._demand.get(entity_id, 0)
            if count > 1:
                self._demand[entity_id] = count - 1
                return
            self._demand.pop(entity_id, None)
            if entity_id not in self._open:
                return
            try:
                await self._async_call(entity_id, False)
            except Exception:
                if raise_on_error:
                    raise
                _LOGGER.warning(
                    "Failed to close actuator %s during cleanup",
                    entity_id,
                    exc_info=True,
                )
                return
            self._open.discard(entity_id)

    @property
    def open_entities(self) -> set[str]:
        """Return entities currently commanded open."""
        return set(self._open)

    async def async_force_close_many(self, entities: list[str]) -> None:
        """Best-effort close of the given entities in order, clearing demand."""
        for entity_id in entities:
            async with self._lock:
                self._demand.pop(entity_id, None)
                self._open.discard(entity_id)
                domain, service = self.service_for(entity_id, False)
                if self.hass.states.get(entity_id) is None:
                    continue
                if not self.hass.services.has_service(domain, service):
                    _LOGGER.debug(
                        "Cannot force close %s: service %s.%s is unavailable",
                        entity_id,
                        domain,
                        service,
                    )
                    continue
                try:
                    await self.hass.services.async_call(
                        domain,
                        service,
                        {"entity_id": entity_id},
                        blocking=True,
                    )
                except Exception:
                    _LOGGER.warning(
                        "Failed to force close actuator %s",
                        entity_id,
                        exc_info=True,
                    )


class IrrigateRuntime:
    """Execute, pause, resume and record irrigation runs for one config entry."""

    def __init__(self, hass: HomeAssistant, entry: Any, config: dict[str, Any]) -> None:
        """Initialize runtime state for a config entry."""
        self.hass = hass
        self.entry = entry
        self.config = config
        self.actuators = ActuatorController(hass)
        self.store: Store[dict[str, Any]] = Store(
            hass, _STORE_VERSION, f"{DOMAIN}.{entry.entry_id}.runtime"
        )
        self._active_runs: dict[str, ActiveRun] = {}
        self._history: list[dict[str, Any]] = []
        self._listeners: set[Callable[[], None]] = set()
        self._config_listeners: set[Callable[[], None]] = set()
        self.scheduler = IrrigateScheduler(hass, self)
        self.weather = IrrigateWeather(hass, self)
        self._startup_interrupted_entities: set[str] = set()
        self._flow_unsub: Callable[[], None] | None = None
        self._stop_unsub: Callable[[], None] | None = None
        self._started_unsub: Callable[[], None] | None = None
        self._save_lock = asyncio.Lock()
        self._lock = asyncio.Lock()
        self._shutdown = False
        self._safety_closed = False

    async def async_initialize(self) -> None:
        """Load persisted state, recover safely and start listeners."""
        await self._async_load_store()
        self._subscribe_flow_entities()
        if self.hass.state is CoreState.running:
            await self._async_safety_close()
            await self.scheduler.async_start()
        else:
            self._started_unsub = async_at_started(
                self.hass, self._async_on_hass_started
            )
        self._stop_unsub = self.hass.bus.async_listen_once(
            EVENT_HOMEASSISTANT_STOP, self._async_on_hass_stop
        )

    async def _async_on_hass_started(self, _hass: HomeAssistant) -> None:
        await self._async_safety_close()
        await self.scheduler.async_start()

    async def _async_safety_close(self) -> None:
        """Close every configured or previously active actuator once."""
        if self._safety_closed:
            return
        self._safety_closed = True
        await self.actuators.async_force_close_many(
            self._ordered_for_close(
                self.configured_actuator_entities() | self._startup_interrupted_entities
            )
        )

    async def _async_on_hass_stop(self, _event: Event) -> None:
        await self.async_shutdown()

    async def async_shutdown(self) -> None:
        """Stop all runs, close actuators and persist an interrupted state."""
        async with self._lock:
            if self._shutdown:
                return
            self._shutdown = True
            self.scheduler.async_shutdown()
            self.weather.invalidate()
            self._unsubscribe_flow_entities()
            if self._stop_unsub is not None:
                self._stop_unsub()
                self._stop_unsub = None
            if self._started_unsub is not None:
                self._started_unsub()
                self._started_unsub = None

            now = dt_util.utcnow()
            for run in list(self._active_runs.values()):
                await self._async_finalize_run(
                    run,
                    "interrupted",
                    now,
                    active_duration_s=self._current_virtual(run, now, clamp=True),
                )
            await self.actuators.async_force_close_many(
                self._ordered_for_close(
                    self.configured_actuator_entities()
                    | self._startup_interrupted_entities
                    | self.actuators.open_entities
                )
            )
            self._listeners.clear()
            self._config_listeners.clear()

    async def async_update_config(self, config: dict[str, Any]) -> None:
        """Apply a saved configuration to the runtime and sync sensor entities."""
        async with self._lock:
            self.config = config
            self._subscribe_flow_entities()
            self.weather.invalidate()
            await self.scheduler.async_reschedule()
            for listener in list(self._config_listeners):
                try:
                    listener()
                except Exception:
                    _LOGGER.exception("Irrigate config listener failed")
            self._notify()

    def add_config_listener(self, listener: Callable[[], None]) -> Callable[[], None]:
        """Register a callback invoked when the configuration changes."""
        self._config_listeners.add(listener)

        def _remove() -> None:
            self._config_listeners.discard(listener)

        return _remove

    def add_listener(self, listener: Callable[[], None]) -> Callable[[], None]:
        """Register a callback invoked when runtime state changes."""
        self._listeners.add(listener)

        def _remove() -> None:
            self._listeners.discard(listener)

        return _remove

    def _subscribe_flow_entities(self) -> None:
        self._unsubscribe_flow_entities()
        entity_ids = tuple(
            sorted(
                {
                    zone["flow_entity_id"]
                    for zone in self.config.get("zones", [])
                    if zone.get("flow_entity_id")
                }
            )
        )
        if entity_ids:
            self._flow_unsub = async_track_state_change_event(
                self.hass, entity_ids, self._async_flow_state_changed
            )

    def _unsubscribe_flow_entities(self) -> None:
        if self._flow_unsub is not None:
            self._flow_unsub()
            self._flow_unsub = None

    @callback
    def _async_flow_state_changed(self, _event: Event) -> None:
        if self._active_runs:
            self._notify()

    def configured_actuator_entities(self) -> set[str]:
        """Return every actuator entity the current configuration can operate."""
        entities: set[str] = set()
        for zone in self.config.get("zones", []):
            if zone.get("entity_id"):
                entities.add(zone["entity_id"])
        for controller in self.config.get("controllers", []):
            if controller.get("master_valve"):
                entities.add(controller["master_valve"])
        for node in self.config.get("hydraulics", {}).get("nodes", []):
            if node.get("kind") == "pump" and node.get("entity_id"):
                entities.add(node["entity_id"])
        return entities

    def _ordered_for_close(self, entities: set[str]) -> list[str]:
        """Order entities so zone valves close before master valves and pumps."""
        pumps = {
            node["entity_id"]
            for node in self.config.get("hydraulics", {}).get("nodes", [])
            if node.get("kind") == "pump" and node.get("entity_id")
        }
        masters = {
            controller["master_valve"]
            for controller in self.config.get("controllers", [])
            if controller.get("master_valve")
        }

        def _key(entity_id: str) -> tuple[int, str]:
            if entity_id in pumps:
                return 2, entity_id
            if entity_id in masters:
                return 1, entity_id
            return 0, entity_id

        return sorted(entities, key=_key)

    async def _async_load_store(self) -> None:
        data = await self.store.async_load()
        if not isinstance(data, dict):
            return
        history = data.get("history")
        if isinstance(history, list):
            self._history = [dict(item) for item in history if isinstance(item, dict)][
                -_MAX_HISTORY:
            ]
        active = data.get("active_runs")
        if not isinstance(active, list) or not active:
            return
        now = dt_util.utcnow()
        interrupted = False
        for snapshot in active:
            if not isinstance(snapshot, dict):
                continue
            interrupted = True
            for entity_id in snapshot.get("actuator_entities", []):
                if isinstance(entity_id, str):
                    self._startup_interrupted_entities.add(entity_id)
            record = self._record_from_snapshot(
                snapshot, status="interrupted", ended_at=now
            )
            self._history.append(record)
        if interrupted:
            self._history = self._history[-_MAX_HISTORY:]
            await self._async_save()

    def _record_from_snapshot(
        self, snapshot: dict[str, Any], *, status: str, ended_at: datetime
    ) -> dict[str, Any]:
        started = self._parse_datetime(snapshot.get("started_at")) or ended_at
        wall_duration = max(0.0, (ended_at - started).total_seconds())
        pauses: list[dict[str, Any]] = []
        raw_pauses = snapshot.get("pauses", [])
        if isinstance(raw_pauses, list):
            for pause in raw_pauses:
                if not isinstance(pause, dict):
                    continue
                end_s = pause.get("end_s")
                pauses.append(
                    {
                        "start_s": _as_float(pause.get("start_s"), 0.0),
                        "end_s": (
                            round(wall_duration, 3)
                            if end_s is None
                            else _as_float(end_s, 0.0)
                        ),
                    }
                )
        raw_leaves = snapshot.get("leaves", [])
        raw_intervals = snapshot.get("zone_intervals", [])
        raw_warnings = snapshot.get("warnings", [])
        return {
            "run_id": snapshot.get("run_id", uuid.uuid4().hex),
            "kind": snapshot.get("kind", "sequence"),
            "sequence_id": snapshot.get("sequence_id"),
            "sequence_name": snapshot.get("sequence_name"),
            "zone_id": snapshot.get("zone_id"),
            "zone_name": snapshot.get("zone_name"),
            "status": status,
            "error": snapshot.get("error"),
            "started_at": started.isoformat(),
            "ended_at": ended_at.isoformat(),
            "planned_duration_s": round(
                _as_float(snapshot.get("plan_total_s"), 0.0), 3
            ),
            "total_s": round(_as_float(snapshot.get("total_s"), 0.0), 3),
            "active_duration_s": round(_as_float(snapshot.get("elapsed_s"), 0.0), 3),
            "wall_duration_s": round(wall_duration, 3),
            "scale": snapshot.get("scale"),
            "mode": snapshot.get("mode"),
            "leaves": list(raw_leaves) if isinstance(raw_leaves, list) else [],
            "zone_intervals": (
                list(raw_intervals) if isinstance(raw_intervals, list) else []
            ),
            "pauses": pauses,
            "volume_l": snapshot.get("volume_l"),
            "flow_lpm": snapshot.get("flow_lpm"),
            "warnings": list(raw_warnings) if isinstance(raw_warnings, list) else [],
        }

    @staticmethod
    def _parse_datetime(value: Any) -> datetime | None:
        if not isinstance(value, str):
            return None
        parsed = dt_util.parse_datetime(value)
        if parsed is None:
            return None
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=UTC)
        return parsed.astimezone(UTC)

    def _snapshot_run(
        self, run: ActiveRun, now: datetime | None = None
    ) -> dict[str, Any]:
        now = now or dt_util.utcnow()
        elapsed = self._current_virtual(run, now, clamp=True)
        pauses = [
            {"start_s": item["start_s"], "end_s": item.get("end_s")}
            for item in run.pauses
        ]
        actuator_entities = sorted(
            {zone.entity_id for zone in run.zones.values()} | set(run.shared_intervals)
        )
        volume = self._current_volume(run, now)
        return {
            "run_id": run.run_id,
            "kind": run.kind,
            "sequence_id": run.sequence_id,
            "sequence_name": run.sequence_name,
            "zone_id": run.zone_id,
            "zone_name": run.zone_name,
            "started_at": run.started_at.isoformat(),
            "plan_total_s": run.plan_total_s,
            "total_s": run.total_s,
            "scale": run.scale,
            "mode": run.mode,
            "leaves": run.leaves,
            "elapsed_s": round(elapsed, 3),
            "warnings": run.warnings,
            "zone_intervals": run.zone_intervals,
            "pauses": pauses,
            "volume_l": round(volume, 2) if volume is not None else None,
            "flow_lpm": run.peak_flow_lpm,
            "error": run.error,
            "actuator_entities": actuator_entities,
        }

    async def _async_save(self) -> None:
        async with self._save_lock:
            data = {
                "active_runs": [
                    self._snapshot_run(run) for run in self._active_runs.values()
                ],
                "history": self._history[-_MAX_HISTORY:],
            }
            await self.store.async_save(data)

    def _notify(self) -> None:
        for listener in list(self._listeners):
            try:
                listener()
            except Exception:
                _LOGGER.exception("Irrigate runtime listener failed")

    def _fire_event(self, event_type: str, data: dict[str, Any]) -> None:
        self.hass.bus.async_fire(event_type, data)

    @staticmethod
    def _current_virtual(
        run: ActiveRun, now: datetime, *, clamp: bool = False
    ) -> float:
        if run.state == "paused":
            value = run.paused_virtual or 0.0
        else:
            elapsed = (now - run.anchor_wall).total_seconds()
            value = run.anchor_virtual + max(0.0, elapsed)
        if clamp:
            value = min(run.total_s, max(0.0, value))
        return value

    @staticmethod
    def _wall_offset(run: ActiveRun, wall_time: datetime) -> float:
        return round(max(0.0, (wall_time - run.started_at).total_seconds()), 3)

    def _design_flow(self, run: ActiveRun, zone_ids: set[str] | None) -> float | None:
        if not zone_ids:
            return 0.0
        flows = [
            run.zones[zone_id].flow_lpm
            for zone_id in zone_ids
            if zone_id in run.zones and run.zones[zone_id].flow_lpm is not None
        ]
        if not flows:
            return None
        return round(sum(float(flow) for flow in flows), 2)

    def _measured_flow(self, run: ActiveRun, zone_ids: set[str]) -> float | None:
        total = 0.0
        found = False
        for zone_id in zone_ids:
            zone = run.zones.get(zone_id)
            if zone is None or not zone.flow_entity_id:
                continue
            value = self._flow_sensor_lpm(zone.flow_entity_id)
            if value is None:
                continue
            total += value
            found = True
        return round(total, 2) if found else None

    def _flow_sensor_lpm(self, entity_id: str) -> float | None:
        state = self.hass.states.get(entity_id)
        if state is None:
            return None
        try:
            value = float(state.state)
        except TypeError, ValueError:
            return None
        if not math.isfinite(value) or value < 0:
            return None
        unit = (
            str(state.attributes.get("unit_of_measurement") or "")
            .strip()
            .lower()
            .replace(" ", "")
        )
        factor = 1.0
        if unit in ("l/min", "lpm", "l/minute", "litre/min", "liter/min"):
            factor = 1.0
        elif unit in ("l/h", "l/hr", "l/hour", "litre/h", "liter/h"):
            factor = 1.0 / 60.0
        elif unit in ("m³/h", "m3/h", "m^3/h"):
            factor = 1000.0 / 60.0
        elif unit == "ml/min":
            factor = 0.001
        elif unit in ("gal/min", "gpm"):
            factor = 3.785411784
        return value * factor

    def _current_volume(
        self, run: ActiveRun, now: datetime | None = None
    ) -> float | None:
        if not any(zone.flow_lpm is not None for zone in run.zones.values()):
            return None
        now = now or dt_util.utcnow()
        total = run.completed_volume_l
        for zone_id in run.open_zones:
            zone = run.zones.get(zone_id)
            opened = run.zone_open_since.get(zone_id)
            if zone is None or zone.flow_lpm is None or opened is None:
                continue
            elapsed = max(0.0, (now - opened).total_seconds())
            total += float(zone.flow_lpm) * elapsed / 60.0
        return round(total, 2)

    def _open_zone_interval(
        self, run: ActiveRun, zone_id: str, wall_now: datetime
    ) -> None:
        if zone_id in run.open_zones:
            return
        run.open_zones.add(zone_id)
        run.zone_open_since[zone_id] = wall_now

    def _close_zone_interval(
        self, run: ActiveRun, zone_id: str, wall_now: datetime
    ) -> None:
        opened = run.zone_open_since.pop(zone_id, None)
        run.open_zones.discard(zone_id)
        if opened is None:
            return
        start_offset = max(0.0, (opened - run.started_at).total_seconds())
        end_offset = max(start_offset, (wall_now - run.started_at).total_seconds())
        zone = run.zones.get(zone_id)
        run.zone_intervals.append(
            {
                "zone_id": zone_id,
                "zone_name": zone.name if zone else zone_id,
                "start_s": round(start_offset, 3),
                "end_s": round(end_offset, 3),
            }
        )
        if zone is not None and zone.flow_lpm is not None:
            run.completed_volume_l += (
                float(zone.flow_lpm) * (end_offset - start_offset) / 60.0
            )

    async def _async_apply_at_time(
        self, run: ActiveRun, virtual: float, wall_now: datetime
    ) -> None:
        active_leaves = [
            leaf for leaf in run.leaves if leaf["start_s"] <= virtual < leaf["end_s"]
        ]
        desired_zone_ids = {leaf["zone_id"] for leaf in active_leaves}
        flow = self._design_flow(run, desired_zone_ids)
        if flow is not None and (run.peak_flow_lpm is None or flow > run.peak_flow_lpm):
            run.peak_flow_lpm = flow
        zone_entities = {
            run.zones[zone_id].entity_id
            for zone_id in desired_zone_ids
            if zone_id in run.zones
        }
        shared_entities = {
            entity_id
            for entity_id, intervals in run.shared_intervals.items()
            if any(start <= virtual < end for start, end in intervals)
        }
        desired_entities = zone_entities | shared_entities
        await self._async_reconcile(
            run,
            desired_entities,
            desired_zone_ids,
            wall_now,
        )

    async def _async_reconcile(
        self,
        run: ActiveRun,
        desired_entities: set[str],
        desired_zone_ids: set[str],
        wall_now: datetime,
    ) -> None:
        shared_role_entities = set(run.shared_intervals)
        removed = run.acquired - desired_entities
        new = desired_entities - run.acquired

        for zone_id in run.open_zones - desired_zone_ids:
            self._close_zone_interval(run, zone_id, wall_now)

        def _close_key(entity_id: str) -> tuple[int, str]:
            if entity_id in shared_role_entities:
                priority = 2 if entity_id in run.pump_entities else 1
            else:
                priority = 0
            return priority, entity_id

        for entity_id in sorted(removed, key=_close_key):
            await self.actuators.async_release(entity_id)
            run.acquired.discard(entity_id)

        def _open_key(entity_id: str) -> tuple[int, str]:
            if entity_id in run.pump_entities:
                priority = 0
            elif entity_id in shared_role_entities:
                priority = 1
            else:
                priority = 2
            return priority, entity_id

        for entity_id in sorted(new, key=_open_key):
            await self.actuators.async_acquire(entity_id)
            run.acquired.add(entity_id)

        for zone_id in desired_zone_ids - run.open_zones:
            self._open_zone_interval(run, zone_id, wall_now)

    def _boundary_times(self, run: ActiveRun) -> list[float]:
        times = [run.total_s]
        for leaf in run.leaves:
            times.extend((float(leaf["start_s"]), float(leaf["end_s"])))
        for intervals in run.shared_intervals.values():
            for start, end in intervals:
                times.extend((start, end))
        return times

    def _next_boundary(self, run: ActiveRun, virtual: float) -> float | None:
        future = [
            time for time in self._boundary_times(run) if time > virtual + _EPSILON
        ]
        return min(future) if future else None

    def _schedule_next_timer(self, run: ActiveRun, virtual: float) -> None:
        if run.timer_unsub is not None:
            run.timer_unsub()
            run.timer_unsub = None
        next_boundary = self._next_boundary(run, virtual)
        if next_boundary is None:
            return
        point = run.anchor_wall + timedelta(seconds=next_boundary - run.anchor_virtual)
        run.timer_generation += 1
        generation = run.timer_generation

        @callback
        def _fire(now: datetime) -> None:
            if run.timer_generation != generation:
                return
            run.timer_unsub = None
            self.hass.async_create_task(
                self._async_on_timer(run.run_id, now, generation)
            )

        run.timer_unsub = async_track_point_in_utc_time(self.hass, _fire, point)

    def _cancel_timer(self, run: ActiveRun) -> None:
        run.timer_generation += 1
        if run.timer_unsub is not None:
            run.timer_unsub()
            run.timer_unsub = None

    async def _async_on_timer(
        self, run_id: str, wall_now: datetime, generation: int
    ) -> None:
        async with self._lock:
            run = self._active_runs.get(run_id)
            if (
                run is None
                or run.state != "running"
                or run.timer_generation != generation
            ):
                return
            try:
                await self._async_tick(run, wall_now)
            except Exception as err:
                _LOGGER.exception("Irrigate run %s tick failed", run_id)
                await self._async_finalize_run(
                    run,
                    "failed",
                    dt_util.utcnow(),
                    error=str(err),
                    active_duration_s=self._current_virtual(
                        run, dt_util.utcnow(), clamp=True
                    ),
                )

    async def _async_tick(self, run: ActiveRun, wall_now: datetime) -> None:
        if run.state != "running" or run.run_id not in self._active_runs:
            return
        virtual = self._current_virtual(run, wall_now, clamp=True)
        try:
            await self._async_apply_at_time(run, virtual, wall_now)
        except Exception as err:  # noqa: BLE001 - fail closed and clean up the run
            await self._async_finalize_run(
                run,
                "failed",
                wall_now,
                error=str(err),
                active_duration_s=virtual,
            )
            return
        if run.run_id not in self._active_runs:
            return
        if virtual >= run.total_s - _EPSILON:
            await self._async_finalize_run(
                run,
                "completed",
                wall_now,
                active_duration_s=run.total_s,
            )
            return
        self._schedule_next_timer(run, virtual)
        await self._async_save()
        self._notify()

    async def _async_finalize_run(
        self,
        run: ActiveRun,
        status: str,
        wall_now: datetime,
        *,
        error: str | None = None,
        active_duration_s: float | None = None,
    ) -> dict[str, Any]:
        self._cancel_timer(run)
        changed = run.run_id in self._active_runs
        self._active_runs.pop(run.run_id, None)
        try:
            await self._async_reconcile(run, set(), set(), wall_now)
        except Exception:
            _LOGGER.warning(
                "Failed closing actuators for run %s", run.run_id, exc_info=True
            )
            for entity_id in list(run.acquired):
                await self.actuators.async_release(entity_id, raise_on_error=False)
                run.acquired.discard(entity_id)
            for zone_id in list(run.open_zones):
                self._close_zone_interval(run, zone_id, wall_now)

        if run.pauses and run.pauses[-1].get("end_s") is None:
            run.pauses[-1]["end_s"] = self._wall_offset(run, wall_now)
        run.pause_started_wall = None

        if active_duration_s is None:
            active_duration_s = (
                run.paused_virtual
                if run.state == "paused" and run.paused_virtual is not None
                else self._current_virtual(run, wall_now, clamp=True)
            )
        run.error = error
        volume = self._current_volume(run, wall_now)
        record = {
            "run_id": run.run_id,
            "kind": run.kind,
            "sequence_id": run.sequence_id,
            "sequence_name": run.sequence_name,
            "zone_id": run.zone_id,
            "zone_name": run.zone_name,
            "status": status,
            "error": error,
            "started_at": run.started_at.isoformat(),
            "ended_at": wall_now.isoformat(),
            "planned_duration_s": round(run.plan_total_s, 3),
            "total_s": round(run.total_s, 3),
            "active_duration_s": round(max(0.0, active_duration_s), 3),
            "wall_duration_s": round(
                max(0.0, (wall_now - run.started_at).total_seconds()), 3
            ),
            "scale": run.scale,
            "mode": run.mode,
            "leaves": run.leaves,
            "zone_intervals": run.zone_intervals,
            "pauses": run.pauses,
            "volume_l": round(volume, 2) if volume is not None else None,
            "flow_lpm": run.peak_flow_lpm,
            "warnings": run.warnings,
        }
        self._history.append(record)
        self._history = self._history[-_MAX_HISTORY:]
        if changed:
            await self._async_save()
        self._notify()
        self._fire_event(EVENT_RUN_FINISHED, dict(record))
        return record

    def _validate_actuator(self, entity_id: str, label: str) -> None:
        state = self.hass.states.get(entity_id)
        if state is None:
            raise HomeAssistantError(f"{label} entity {entity_id} does not exist")
        if state.state in (STATE_UNAVAILABLE, STATE_UNKNOWN):
            raise HomeAssistantError(f"{label} entity {entity_id} is {state.state}")
        domain, service = ActuatorController.service_for(entity_id, True)
        if not self.hass.services.has_service(domain, service):
            raise HomeAssistantError(
                f"Service {domain}.{service} is not available to control {entity_id}"
            )

    def _zone_runtime_info(self, zone: dict[str, Any]) -> ZoneRuntimeInfo:
        return ZoneRuntimeInfo(
            id=zone["id"],
            name=zone["name"],
            entity_id=zone["entity_id"],
            controller_id=zone.get("controller_id"),
            flow_lpm=zone_flow_lpm(zone),
            flow_entity_id=zone.get("flow_entity_id"),
            max_runtime_s=zone.get("max_runtime_s"),
            allow_manual=bool(zone.get("allow_manual", True)),
        )

    def _pump_entities_by_zone(self) -> dict[str, set[str]]:
        nodes = self.config.get("hydraulics", {}).get("nodes", [])
        edges = self.config.get("hydraulics", {}).get("edges", [])
        nodes_by_id = {node["id"]: node for node in nodes}
        incoming: dict[str, list[str]] = {}
        for edge in edges:
            incoming.setdefault(edge["to"], []).append(edge["from"])
        parents = {edge["to"] for edge in edges}
        roots = [node["id"] for node in nodes if node["id"] not in parents]
        controllers_by_id = {
            controller["id"]: controller
            for controller in self.config.get("controllers", [])
        }
        result: dict[str, set[str]] = {}
        for zone in self.config.get("zones", []):
            supply = zone.get("supply_node")
            if supply is None and zone.get("controller_id"):
                controller = controllers_by_id.get(zone["controller_id"])
                if controller is not None:
                    supply = controller.get("supply_node")
            if supply is None and len(roots) == 1:
                supply = roots[0]
            pumps: set[str] = set()
            if supply is not None and supply in nodes_by_id:
                stack = [supply]
                seen: set[str] = set()
                while stack:
                    current = stack.pop()
                    if current in seen:
                        continue
                    seen.add(current)
                    node = nodes_by_id[current]
                    if node["kind"] == "pump" and node.get("entity_id"):
                        pumps.add(node["entity_id"])
                    stack.extend(incoming.get(current, []))
            result[zone["id"]] = pumps
        return result

    def _build_shared_intervals(
        self, leaves: list[dict[str, Any]]
    ) -> tuple[
        dict[str, list[tuple[float, float]]],
        set[str],
        dict[str, ZoneRuntimeInfo],
    ]:
        controllers_by_id = {
            controller["id"]: controller
            for controller in self.config.get("controllers", [])
        }
        zones_by_id = {zone["id"]: zone for zone in self.config.get("zones", [])}
        pumps_by_zone = self._pump_entities_by_zone()
        intervals: dict[str, list[tuple[float, float]]] = {}
        pump_entities: set[str] = set()
        for leaf in leaves:
            zone = zones_by_id[leaf["zone_id"]]
            controller = (
                controllers_by_id.get(zone["controller_id"])
                if zone.get("controller_id")
                else None
            )
            preamble = float(controller["preamble_s"]) if controller else 0.0
            postamble = float(controller["postamble_s"]) if controller else 0.0
            shared = set(pumps_by_zone.get(zone["id"], set()))
            pump_entities |= shared
            if controller is not None and controller.get("master_valve"):
                shared.add(controller["master_valve"])
            for entity_id in shared:
                start = max(0.0, float(leaf["start_s"]) - preamble)
                end = float(leaf["end_s"]) + postamble
                if end > start + _EPSILON:
                    intervals.setdefault(entity_id, []).append((start, end))
        merged: dict[str, list[tuple[float, float]]] = {}
        for entity_id, items in intervals.items():
            items.sort()
            combined: list[tuple[float, float]] = []
            for start, end in items:
                if combined and start <= combined[-1][1] + _EPSILON:
                    combined[-1] = (combined[-1][0], max(combined[-1][1], end))
                else:
                    combined.append((start, end))
            merged[entity_id] = combined
        zone_infos = {
            zone_id: self._zone_runtime_info(zones_by_id[zone_id])
            for zone_id in {leaf["zone_id"] for leaf in leaves}
        }
        return merged, pump_entities, zone_infos

    def _active_remaining_intervals(
        self, run: ActiveRun, now: datetime
    ) -> list[tuple[float, float, str, str | None]]:
        if run.state == "paused":
            base = run.paused_virtual or 0.0
        else:
            base = self._current_virtual(run, now, clamp=True)
        intervals: list[tuple[float, float, str, str | None]] = []
        for leaf in run.leaves:
            end_s = float(leaf["end_s"])
            if end_s <= base + _EPSILON:
                continue
            start_s = float(leaf["start_s"])
            start_rel = max(0.0, start_s - base)
            end_rel = end_s - base
            if end_rel <= start_rel + _EPSILON:
                continue
            zone_info = run.zones.get(leaf["zone_id"])
            intervals.append(
                (
                    start_rel,
                    end_rel,
                    leaf["zone_id"],
                    zone_info.controller_id if zone_info else None,
                )
            )
        return intervals

    def _check_conflicts(
        self,
        leaves: list[dict[str, Any]],
        zones_by_id: dict[str, dict[str, Any]],
        *,
        sequence_id: str | None = None,
    ) -> None:
        if sequence_id is not None and any(
            run.sequence_id == sequence_id for run in self._active_runs.values()
        ):
            raise HomeAssistantError(
                f"Sequence '{sequence_id}' is already running or paused"
            )
        now = dt_util.utcnow()
        new_intervals = [
            (
                float(leaf["start_s"]),
                float(leaf["end_s"]),
                leaf["zone_id"],
                zones_by_id[leaf["zone_id"]].get("controller_id"),
            )
            for leaf in leaves
            if leaf["end_s"] > leaf["start_s"] + _EPSILON
        ]
        active_intervals: list[tuple[float, float, str, str | None]] = []
        for run in self._active_runs.values():
            active_intervals.extend(self._active_remaining_intervals(run, now))

        for new_start, new_end, zone_id, _controller_id in new_intervals:
            for active_start, active_end, active_zone_id, _ in active_intervals:
                if zone_id != active_zone_id:
                    continue
                if (
                    new_start < active_end - _EPSILON
                    and active_start < new_end - _EPSILON
                ):
                    zone = zones_by_id[zone_id]
                    raise HomeAssistantError(
                        f"Zone '{zone['name']}' conflicts with another active run"
                    )

        controllers_by_id = {
            controller["id"]: controller
            for controller in self.config.get("controllers", [])
        }
        for controller_id, controller in controllers_by_id.items():
            limit = controller.get("max_parallel_zones")
            if limit is None:
                continue
            intervals = [
                (start, end)
                for start, end, _zone_id, cid in new_intervals + active_intervals
                if cid == controller_id
            ]
            if not intervals:
                continue
            events: list[tuple[float, int]] = []
            for start, end in intervals:
                events.append((start, 1))
                events.append((end, -1))
            events.sort(key=lambda item: (item[0], item[1]))
            current = 0
            peak = 0
            for _time, delta in events:
                current += delta
                peak = max(peak, current)
            if peak > int(limit):
                raise HomeAssistantError(
                    f"Controller '{controller['name']}' allows at most {limit} "
                    f"parallel zone(s); this would run {peak}"
                )

    def _validate_plan_entities(
        self,
        zones: dict[str, ZoneRuntimeInfo],
        shared_intervals: dict[str, list[tuple[float, float]]],
        pump_entities: set[str],
    ) -> None:
        for zone_info in zones.values():
            self._validate_actuator(
                zone_info.entity_id, f"Zone '{zone_info.name}' valve"
            )
        for entity_id in shared_intervals:
            label = "Pump" if entity_id in pump_entities else "Master valve"
            self._validate_actuator(entity_id, label)

    def _make_run(
        self,
        *,
        kind: RunKind,
        leaves: list[dict[str, Any]],
        zones: dict[str, ZoneRuntimeInfo],
        shared_intervals: dict[str, list[tuple[float, float]]],
        pump_entities: set[str],
        plan_total_s: float,
        scale: float | None,
        mode: str,
        warnings: list[str],
        sequence_id: str | None = None,
        sequence_name: str | None = None,
        zone_id: str | None = None,
        zone_name: str | None = None,
    ) -> ActiveRun:
        total_s = plan_total_s
        for intervals in shared_intervals.values():
            for _start, end in intervals:
                total_s = max(total_s, end)
        now = dt_util.utcnow()
        return ActiveRun(
            run_id=uuid.uuid4().hex,
            kind=kind,
            sequence_id=sequence_id,
            sequence_name=sequence_name,
            zone_id=zone_id,
            zone_name=zone_name,
            leaves=leaves,
            zones=zones,
            shared_intervals=shared_intervals,
            pump_entities=pump_entities,
            plan_total_s=plan_total_s,
            total_s=total_s,
            scale=scale,
            mode=mode,
            warnings=warnings,
            started_at=now,
            anchor_wall=now,
        )

    async def _async_start_run(
        self,
        *,
        kind: RunKind,
        leaves: list[dict[str, Any]],
        plan_total_s: float,
        scale: float | None,
        mode: str,
        warnings: list[str],
        sequence_id: str | None = None,
        sequence_name: str | None = None,
        zone_id: str | None = None,
        zone_name: str | None = None,
    ) -> tuple[ActiveRun, list[str]]:
        shared_intervals, pump_entities, zones = self._build_shared_intervals(leaves)
        self._validate_plan_entities(zones, shared_intervals, pump_entities)
        run = self._make_run(
            kind=kind,
            leaves=leaves,
            zones=zones,
            shared_intervals=shared_intervals,
            pump_entities=pump_entities,
            plan_total_s=plan_total_s,
            scale=scale,
            mode=mode,
            warnings=warnings,
            sequence_id=sequence_id,
            sequence_name=sequence_name,
            zone_id=zone_id,
            zone_name=zone_name,
        )
        self._active_runs[run.run_id] = run
        try:
            await self._async_apply_at_time(run, 0.0, run.started_at)
        except Exception as err:
            for entity_id in list(run.acquired):
                await self.actuators.async_release(entity_id, raise_on_error=False)
                run.acquired.discard(entity_id)
            for open_zone in list(run.open_zones):
                self._close_zone_interval(run, open_zone, run.started_at)
            self._active_runs.pop(run.run_id, None)
            await self._async_save()
            self._notify()
            raise HomeAssistantError(f"Failed to start run: {err}") from err
        self._schedule_next_timer(run, 0.0)
        await self._async_save()
        self._notify()
        self._fire_event(EVENT_RUN_STARTED, self._run_status(run))
        return run, warnings

    @staticmethod
    def _sequence_zone_ids(node: dict[str, Any]) -> set[str]:
        if node["kind"] == "zone":
            return {node["zone_id"]}
        result: set[str] = set()
        for step in node["steps"]:
            result.update(IrrigateRuntime._sequence_zone_ids(step))
        return result

    async def _async_prepare_sequence_plan(
        self,
        sequence_id: str,
        *,
        scale: float | None = None,
        duration_s: float | None = None,
        use_weather: bool = False,
    ) -> tuple[
        dict[str, Any],
        dict[str, Any],
        list[dict[str, Any]],
        float,
        float,
        list[str],
    ]:
        policies = sum(
            policy is not None for policy in (scale, duration_s, use_weather or None)
        )
        if policies > 1:
            raise HomeAssistantError(
                "Specify only one of scale, duration_s or use_weather"
            )
        sequences = {
            sequence["id"]: sequence for sequence in self.config.get("sequences", [])
        }
        sequence = sequences.get(sequence_id)
        if sequence is None:
            raise HomeAssistantError(f"Unknown sequence '{sequence_id}'")
        zone_durations: dict[str, float] | None = None
        weather_warnings: list[str] = []
        if use_weather:
            snapshot = await self.weather.async_snapshot()
            if not snapshot["available"]:
                raise HomeAssistantError(
                    f"Cannot calculate weather runtime: {snapshot['error']}"
                )
            weather_warnings.extend(snapshot.get("warnings", []))
            zone_durations = {}
            for zone_id in self._sequence_zone_ids(sequence["root"]):
                info = snapshot["zones"].get(zone_id)
                if info is None:
                    raise HomeAssistantError(
                        f"Cannot calculate weather runtime for zone '{zone_id}'"
                    )
                if info["error"]:
                    raise HomeAssistantError(
                        f"Cannot calculate weather runtime for zone "
                        f"'{info['zone_name']}': {info['error']}"
                    )
                if info["duration_s"] is None:
                    raise HomeAssistantError(
                        f"Cannot calculate weather runtime for zone "
                        f"'{info['zone_name']}'"
                    )
                if info.get("warning"):
                    weather_warnings.append(info["warning"])
                zone_durations[zone_id] = float(info["duration_s"])
        try:
            plan = build_plan(
                self.config,
                sequence_id,
                scale=scale,
                duration_s=duration_s,
                zone_durations=zone_durations,
            )
        except ValueError as err:
            raise HomeAssistantError(str(err)) from err
        leaves = [
            {
                "zone_id": leaf["zone_id"],
                "zone_name": leaf["zone_name"],
                "start_s": float(leaf["start_s"]),
                "end_s": float(leaf["end_s"]),
                "duration_s": float(leaf["duration_s"]),
            }
            for leaf in plan["leaves"]
        ]
        plan_total = float(plan["total_duration_s"])
        shared_intervals, _, _ = self._build_shared_intervals(leaves)
        total_s = plan_total
        for intervals in shared_intervals.values():
            for _start, end in intervals:
                total_s = max(total_s, end)
        return sequence, plan, leaves, plan_total, total_s, weather_warnings

    async def async_sequence_run_total_s(
        self,
        sequence_id: str,
        *,
        scale: float | None = None,
        duration_s: float | None = None,
        use_weather: bool = False,
    ) -> float:
        """Return the full run duration for a sequence and runtime policy."""
        return (
            await self._async_prepare_sequence_plan(
                sequence_id,
                scale=scale,
                duration_s=duration_s,
                use_weather=use_weather,
            )
        )[4]

    async def async_start_sequence(
        self,
        sequence_id: str,
        *,
        scale: float | None = None,
        duration_s: float | None = None,
        use_weather: bool = False,
    ) -> dict[str, Any]:
        """Start a configured sequence run."""
        async with self._lock:
            if self._shutdown:
                raise HomeAssistantError("Irrigate runtime is shutting down")
            (
                sequence,
                plan,
                leaves,
                plan_total,
                _total_s,
                weather_warnings,
            ) = await self._async_prepare_sequence_plan(
                sequence_id,
                scale=scale,
                duration_s=duration_s,
                use_weather=use_weather,
            )
            analysis = plan["analysis"]
            if analysis["errors"]:
                raise HomeAssistantError(
                    f"Cannot start sequence '{sequence['name']}': "
                    + "; ".join(analysis["errors"])
                )
            if not leaves or plan_total <= _EPSILON:
                raise HomeAssistantError(
                    f"Sequence '{sequence['name']}' has zero duration"
                )
            zones_by_id = {zone["id"]: zone for zone in self.config.get("zones", [])}
            self._check_conflicts(leaves, zones_by_id, sequence_id=sequence_id)
            warnings = list(weather_warnings)
            warnings.extend(analysis["warnings"])
            warnings.extend(config_warnings(self.config))
            mode = (
                "weather"
                if use_weather
                else (
                    "duration"
                    if duration_s is not None
                    else ("scale" if scale is not None else "fixed")
                )
            )
            run, warnings = await self._async_start_run(
                kind="sequence",
                leaves=leaves,
                plan_total_s=plan_total,
                scale=float(plan["scale"]),
                mode=mode,
                warnings=warnings,
                sequence_id=sequence_id,
                sequence_name=sequence["name"],
            )
            return {"run": self._run_status(run), "warnings": warnings}

    async def async_start_zone(
        self,
        zone_id: str,
        duration_s: float | None = None,
        *,
        use_weather: bool = False,
    ) -> dict[str, Any]:
        """Start a manual or weather-calculated run of a single zone."""
        async with self._lock:
            if self._shutdown:
                raise HomeAssistantError("Irrigate runtime is shutting down")
            if (duration_s is None) == (not use_weather):
                raise HomeAssistantError(
                    "Specify either duration_s or use_weather, not both"
                )
            zones_by_id = {zone["id"]: zone for zone in self.config.get("zones", [])}
            zone = zones_by_id.get(zone_id)
            if zone is None:
                raise HomeAssistantError(f"Unknown zone '{zone_id}'")
            if not zone.get("allow_manual", True):
                raise HomeAssistantError(
                    f"Zone '{zone['name']}' does not allow manual runs"
                )
            mode = "manual"
            weather_warnings: list[str] = []
            if use_weather:
                snapshot = await self.weather.async_snapshot()
                if not snapshot["available"]:
                    raise HomeAssistantError(
                        f"Cannot calculate weather runtime: {snapshot['error']}"
                    )
                info = snapshot["zones"].get(zone_id)
                if info is None:
                    raise HomeAssistantError(
                        f"Cannot calculate weather runtime for zone '{zone['name']}'"
                    )
                if info["error"]:
                    raise HomeAssistantError(
                        f"Cannot calculate weather runtime for zone "
                        f"'{zone['name']}': {info['error']}"
                    )
                if info["duration_s"] is None:
                    raise HomeAssistantError(
                        f"Cannot calculate weather runtime for zone '{zone['name']}'"
                    )
                duration = float(info["duration_s"])
                if duration <= _EPSILON:
                    raise HomeAssistantError(
                        f"No irrigation needed for zone '{zone['name']}' "
                        "with current weather and rainfall"
                    )
                mode = "weather"
                weather_warnings.extend(snapshot.get("warnings", []))
                if info.get("warning"):
                    weather_warnings.append(info["warning"])
            else:
                duration = float(duration_s) if duration_s is not None else 0.0
            if not math.isfinite(duration) or duration <= 0:
                raise HomeAssistantError("duration_s must be > 0")
            max_runtime = zone.get("max_runtime_s")
            if max_runtime is not None and duration > float(max_runtime) + _EPSILON:
                raise HomeAssistantError(
                    f"Zone '{zone['name']}' has a maximum runtime of "
                    f"{float(max_runtime):.0f}s"
                )
            leaf = {
                "zone_id": zone_id,
                "zone_name": zone["name"],
                "start_s": 0.0,
                "end_s": duration,
                "duration_s": duration,
            }
            self._check_conflicts([leaf], zones_by_id)
            warnings = list(weather_warnings)
            warnings.extend(analyze_plan(self.config, [leaf])["warnings"])
            run, warnings = await self._async_start_run(
                kind="zone",
                leaves=[leaf],
                plan_total_s=duration,
                scale=None,
                mode=mode,
                warnings=warnings,
                zone_id=zone_id,
                zone_name=zone["name"],
            )
            return {"run": self._run_status(run), "warnings": warnings}

    def _find_run(self, run_id: str) -> ActiveRun:
        run = self._active_runs.get(run_id)
        if run is None:
            raise HomeAssistantError(f"Run '{run_id}' is not active")
        return run

    async def async_pause_run(self, run_id: str | None = None) -> dict[str, Any]:
        """Pause one run, or all running runs when no id is given."""
        async with self._lock:
            if run_id is not None:
                runs = [self._find_run(run_id)]
            else:
                runs = [
                    run for run in self._active_runs.values() if run.state == "running"
                ]
            paused: list[dict[str, Any]] = []
            for run in runs:
                if run.state != "running":
                    raise HomeAssistantError(f"Run '{run.run_id}' is not running")
                now = dt_util.utcnow()
                virtual = self._current_virtual(run, now, clamp=True)
                if virtual >= run.total_s - _EPSILON:
                    await self._async_finalize_run(
                        run,
                        "completed",
                        now,
                        active_duration_s=run.total_s,
                    )
                    continue
                try:
                    await self._async_reconcile(run, set(), set(), now)
                except Exception as err:
                    await self._async_finalize_run(
                        run,
                        "failed",
                        now,
                        error=str(err),
                        active_duration_s=virtual,
                    )
                    raise HomeAssistantError(f"Failed to pause run: {err}") from err
                self._cancel_timer(run)
                run.state = "paused"
                run.paused_virtual = virtual
                run.pause_started_wall = now
                run.pauses.append(
                    {"start_s": self._wall_offset(run, now), "end_s": None}
                )
                await self._async_save()
                self._notify()
                status = self._run_status(run, now)
                self._fire_event(EVENT_RUN_STATE_CHANGED, status)
                paused.append(status)
            return {"runs": paused}

    async def async_resume_run(self, run_id: str | None = None) -> dict[str, Any]:
        """Resume one paused run, or all paused runs when no id is given."""
        async with self._lock:
            if run_id is not None:
                runs = [self._find_run(run_id)]
            else:
                runs = [
                    run for run in self._active_runs.values() if run.state == "paused"
                ]
            resumed: list[dict[str, Any]] = []
            for run in runs:
                if run.state != "paused":
                    raise HomeAssistantError(f"Run '{run.run_id}' is not paused")
                now = dt_util.utcnow()
                paused_virtual = run.paused_virtual or 0.0
                if run.pauses and run.pauses[-1].get("end_s") is None:
                    run.pauses[-1]["end_s"] = self._wall_offset(run, now)
                run.state = "running"
                run.anchor_wall = now
                run.anchor_virtual = paused_virtual
                run.paused_virtual = None
                run.pause_started_wall = None
                try:
                    await self._async_apply_at_time(run, paused_virtual, now)
                except Exception as err:
                    await self._async_finalize_run(
                        run,
                        "failed",
                        now,
                        error=str(err),
                        active_duration_s=paused_virtual,
                    )
                    raise HomeAssistantError(f"Failed to resume run: {err}") from err
                self._schedule_next_timer(run, paused_virtual)
                await self._async_save()
                self._notify()
                status = self._run_status(run, now)
                self._fire_event(EVENT_RUN_STATE_CHANGED, status)
                resumed.append(status)
            return {"runs": resumed}

    async def async_cancel_run(self, run_id: str | None = None) -> dict[str, Any]:
        """Cancel one run, or all active runs when no id is given."""
        async with self._lock:
            if run_id is not None:
                runs = [self._find_run(run_id)]
            else:
                runs = list(self._active_runs.values())
            cancelled: list[dict[str, Any]] = []
            for run in runs:
                now = dt_util.utcnow()
                active_duration = self._current_virtual(run, now, clamp=True)
                record = await self._async_finalize_run(
                    run,
                    "cancelled",
                    now,
                    active_duration_s=active_duration,
                )
                cancelled.append(record)
            return {"runs": cancelled}

    def _run_status(
        self, run: ActiveRun, now: datetime | None = None
    ) -> dict[str, Any]:
        now = now or dt_util.utcnow()
        virtual = self._current_virtual(run, now, clamp=True)
        active_leaves = (
            [leaf for leaf in run.leaves if leaf["start_s"] <= virtual < leaf["end_s"]]
            if run.state == "running"
            else []
        )
        active_zone_ids: list[str] = []
        active_zone_names: list[str] = []
        for leaf in active_leaves:
            zone_id = leaf["zone_id"]
            if zone_id in active_zone_ids:
                continue
            active_zone_ids.append(zone_id)
            active_zone_names.append(
                run.zones[zone_id].name if zone_id in run.zones else zone_id
            )
        open_zone_ids = sorted(run.open_zones)
        volume = self._current_volume(run, now)
        flow = self._design_flow(run, run.open_zones)
        measured = self._measured_flow(run, run.open_zones)
        progress = (
            round(min(100.0, max(0.0, virtual / run.total_s * 100.0)), 1)
            if run.total_s > _EPSILON
            else 100.0
        )
        return {
            "run_id": run.run_id,
            "kind": run.kind,
            "state": run.state,
            "sequence_id": run.sequence_id,
            "sequence_name": run.sequence_name,
            "zone_id": run.zone_id,
            "zone_name": run.zone_name,
            "started_at": run.started_at.isoformat(),
            "elapsed_s": round(virtual, 3),
            "remaining_s": round(max(0.0, run.total_s - virtual), 3),
            "total_s": round(run.total_s, 3),
            "planned_duration_s": round(run.plan_total_s, 3),
            "progress_pct": progress,
            "active_zones": active_zone_ids,
            "active_zone_names": active_zone_names,
            "open_zones": open_zone_ids,
            "flow_lpm": flow,
            "measured_flow_lpm": measured,
            "volume_l": round(volume, 2) if volume is not None else None,
            "scale": run.scale,
            "mode": run.mode,
            "warnings": run.warnings,
            "error": run.error,
            "paused_at": (
                run.pause_started_wall.isoformat()
                if run.pause_started_wall is not None
                else None
            ),
        }

    def sequence_entity_id(self, sequence_id: str) -> str | None:
        """Return the entity id of the sequence sensor if it exists."""
        registry = er.async_get(self.hass)
        return registry.async_get_entity_id(
            "sensor", DOMAIN, f"{self.entry.entry_id}_{sequence_id}"
        )

    def sequence_is_idle(self, sequence_id: str) -> bool:
        """Return True when no run for the sequence is active."""
        return not any(
            run.sequence_id == sequence_id for run in self._active_runs.values()
        )

    def _last_run_for_sequence(self, sequence_id: str) -> dict[str, Any] | None:
        for record in reversed(self._history):
            if record.get("sequence_id") == sequence_id:
                return record
        return None

    def active_run_state(self, run_id: str) -> str | None:
        """Return the state of an active run or None when it has ended."""
        run = self._active_runs.get(run_id)
        return run.state if run is not None else None

    def history_run_by_id(self, run_id: str) -> dict[str, Any] | None:
        """Return a finished run record by id."""
        for record in reversed(self._history):
            if record.get("run_id") == run_id:
                return dict(record)
        return None

    def sequence_sensor_state(self, sequence_id: str) -> dict[str, Any]:
        """Return the state and attributes for a sequence sensor."""
        run = next(
            (
                item
                for item in self._active_runs.values()
                if item.sequence_id == sequence_id
            ),
            None,
        )
        last = self._last_run_for_sequence(sequence_id)
        attrs: dict[str, Any] = {
            "sequence_id": sequence_id,
            "run_id": None,
            "run_kind": None,
            "started_at": None,
            "elapsed_s": 0.0,
            "remaining_s": 0.0,
            "total_s": 0.0,
            "progress_pct": 0.0,
            "active_zones": [],
            "active_zone_names": [],
            "open_zones": [],
            "flow_lpm": 0.0,
            "measured_flow_lpm": None,
            "volume_l": None,
            "scale": None,
            "mode": None,
            "warnings": [],
            "error": None,
            "last_run_id": last.get("run_id") if last else None,
            "last_run_status": last.get("status") if last else None,
            "last_run_started_at": last.get("started_at") if last else None,
            "last_run_ended_at": last.get("ended_at") if last else None,
            "last_run_duration_s": last.get("active_duration_s") if last else None,
            "last_run_volume_l": last.get("volume_l") if last else None,
        }
        if run is None:
            return {"state": "idle", "attributes": attrs}
        status = self._run_status(run)
        attrs.update(
            {
                "run_id": status["run_id"],
                "run_kind": status["kind"],
                "started_at": status["started_at"],
                "elapsed_s": status["elapsed_s"],
                "remaining_s": status["remaining_s"],
                "total_s": status["total_s"],
                "progress_pct": status["progress_pct"],
                "active_zones": status["active_zones"],
                "active_zone_names": status["active_zone_names"],
                "open_zones": status["open_zones"],
                "flow_lpm": status["flow_lpm"],
                "measured_flow_lpm": status["measured_flow_lpm"],
                "volume_l": status["volume_l"],
                "scale": status["scale"],
                "mode": status["mode"],
                "warnings": status["warnings"],
                "error": status["error"],
            }
        )
        return {"state": status["state"], "attributes": attrs}

    async def async_status_payload(self) -> dict[str, Any]:
        """Refresh weather inputs and return the panel runtime payload."""
        await self.weather.async_snapshot()
        return self.status_payload()

    def status_payload(self) -> dict[str, Any]:
        """Return active run status and sequence entity states for the panel."""
        now = dt_util.utcnow()
        active = [self._run_status(run, now) for run in self._active_runs.values()]
        sequences: dict[str, Any] = {}
        for sequence in self.config.get("sequences", []):
            sequence_id = sequence["id"]
            sensor = self.sequence_sensor_state(sequence_id)
            sequences[sequence_id] = {
                "state": sensor["state"],
                "entity_id": self.sequence_entity_id(sequence_id),
                "attributes": sensor["attributes"],
            }
        return {
            "active_runs": active,
            "sequences": sequences,
            "schedules": self.scheduler.status_payload(),
            "weather": self.weather.sync_snapshot(),
            "server_time": now.isoformat(),
        }

    def history_payload(
        self, sequence_id: str | None = None, limit: int = 20
    ) -> dict[str, Any]:
        """Return recent finished or interrupted runs, newest first."""
        items = self._history
        if sequence_id is not None:
            items = [item for item in items if item.get("sequence_id") == sequence_id]
        selected = list(reversed(items))[: max(0, int(limit))]
        return {"runs": [dict(item) for item in selected]}


def _as_float(value: Any, default: float) -> float:
    """Convert a persisted numeric value, falling back safely."""
    if isinstance(value, bool):
        return default
    try:
        result = float(value)
    except TypeError, ValueError:
        return default
    return result if math.isfinite(result) else default
