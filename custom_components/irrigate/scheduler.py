"""Schedule execution engine for Irrigate."""

from collections.abc import Callable
from datetime import datetime, time, timedelta
import logging
from typing import TYPE_CHECKING, Any

from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.event import async_track_point_in_utc_time
from homeassistant.helpers.sun import get_astral_event_date
from homeassistant.util import dt as dt_util

from .const import EVENT_SCHEDULE_TRIGGERED

if TYPE_CHECKING:
    from .runtime import IrrigateRuntime

_LOGGER = logging.getLogger(__name__)

_SEARCH_DAYS = 370


class IrrigateScheduler:
    """Evaluate schedules and trigger configured sequence runs."""

    def __init__(self, hass: HomeAssistant, runtime: IrrigateRuntime) -> None:
        """Initialize the scheduler."""
        self.hass = hass
        self.runtime = runtime
        self._timers: dict[str, Callable[[], None]] = {}
        self._generations: dict[str, int] = {}
        self._next_runs: dict[str, datetime] = {}
        self._next_errors: dict[str, str] = {}
        self._status: dict[str, dict[str, Any]] = {}
        self._listeners: set[Callable[[], None]] = set()
        self._started = False
        self._shutdown = False

    def add_listener(self, listener: Callable[[], None]) -> Callable[[], None]:
        """Register a callback invoked when schedule state changes."""
        self._listeners.add(listener)

        def _remove() -> None:
            self._listeners.discard(listener)

        return _remove

    @callback
    def _notify(self) -> None:
        for listener in list(self._listeners):
            try:
                listener()
            except Exception:
                _LOGGER.exception("Irrigate scheduler listener failed")

    async def async_start(self) -> None:
        """Start scheduling automatic triggers."""
        if self._started or self._shutdown:
            return
        self._started = True
        await self.async_reschedule()

    @callback
    def async_shutdown(self) -> None:
        """Cancel all scheduled timers."""
        self._shutdown = True
        self._started = False
        self._cancel_all_timers()
        self._next_runs.clear()
        self._listeners.clear()

    async def async_reschedule(self) -> None:
        """Recompute all timers after a configuration change."""
        if not self._started or self._shutdown:
            return
        self._cancel_all_timers()
        self._next_runs.clear()
        schedules = self._schedules()
        for schedule_id in list(self._status):
            if schedule_id not in schedules:
                self._status.pop(schedule_id, None)
                self._next_errors.pop(schedule_id, None)
        for schedule_id, schedule in schedules.items():
            if not schedule.get("enabled", True):
                self._next_runs.pop(schedule_id, None)
                self._next_errors.pop(schedule_id, None)
                continue
            await self._arm_schedule(schedule, after=dt_util.utcnow())
        self._notify()

    @callback
    def _cancel_timer(self, schedule_id: str) -> int:
        generation = self._generations.get(schedule_id, 0) + 1
        self._generations[schedule_id] = generation
        if unsub := self._timers.pop(schedule_id, None):
            unsub()
        return generation

    @callback
    def _cancel_all_timers(self) -> None:
        for schedule_id in set(self._generations) | set(self._timers):
            self._cancel_timer(schedule_id)
        self._timers.clear()

    def _schedules(self) -> dict[str, dict[str, Any]]:
        return {
            schedule["id"]: schedule
            for schedule in self.runtime.config.get("schedules", [])
        }

    def _get_schedule(self, schedule_id: str) -> dict[str, Any] | None:
        return self._schedules().get(schedule_id)

    @staticmethod
    def _empty_status() -> dict[str, Any]:
        return {
            "last_scheduled_for": None,
            "last_triggered_at": None,
            "last_result": None,
            "last_error": None,
            "last_run_id": None,
            "last_sequence_id": None,
        }

    @staticmethod
    def _runtime_kwargs(schedule: dict[str, Any]) -> dict[str, Any]:
        policy = schedule.get("runtime") or {"type": "fixed"}
        policy_type = policy.get("type", "fixed")
        if policy_type == "scale":
            return {"scale": float(policy.get("factor", 1))}
        if policy_type == "duration":
            return {"duration_s": float(policy.get("duration_s", 0))}
        if policy_type == "et":
            return {"use_weather": True}
        return {}

    async def _finish_duration_s(self, schedule: dict[str, Any]) -> float:
        return await self.runtime.async_sequence_run_total_s(
            schedule["sequence_id"], **self._runtime_kwargs(schedule)
        )

    async def _arm_schedule(
        self, schedule: dict[str, Any], *, after: datetime
    ) -> datetime | None:
        schedule_id = schedule["id"]
        generation = self._cancel_timer(schedule_id)
        self._next_errors.pop(schedule_id, None)
        duration_s: float | None = None
        if schedule.get("anchor", "start") == "finish":
            try:
                duration_s = await self._finish_duration_s(schedule)
            except (HomeAssistantError, ValueError) as err:
                message = str(err) or err.__class__.__name__
                self._next_errors[schedule_id] = message
                self._next_runs.pop(schedule_id, None)
                return None
        next_at = self._next_occurrence(schedule, after, duration_s=duration_s)
        if next_at is None:
            self._next_errors[schedule_id] = "No future occurrence"
            self._next_runs.pop(schedule_id, None)
            return None
        self._next_runs[schedule_id] = next_at

        @callback
        def _fire(_now: datetime) -> None:
            self._async_fire_schedule(schedule_id, next_at, generation)

        self._timers[schedule_id] = async_track_point_in_utc_time(
            self.hass, _fire, next_at
        )
        return next_at

    def _next_occurrence(
        self,
        schedule: dict[str, Any],
        after: datetime,
        *,
        duration_s: float | None,
    ) -> datetime | None:
        when = schedule.get("when") or {"type": "time", "time": "06:00"}
        anchor = schedule.get("anchor", "start")
        months = schedule.get("months")
        weekdays = schedule.get("weekdays")
        local_tz = dt_util.get_default_time_zone()
        start_date = dt_util.as_local(after).date()
        offset_s = float(duration_s) if anchor == "finish" and duration_s else 0.0

        for day_offset in range(_SEARCH_DAYS):
            candidate = start_date + timedelta(days=day_offset)
            if months is not None and candidate.month not in months:
                continue
            if weekdays is not None and candidate.weekday() not in weekdays:
                continue
            if when["type"] == "time":
                hour, minute = (int(part) for part in when["time"].split(":"))
                local = datetime.combine(candidate, time(hour, minute)).replace(
                    tzinfo=local_tz
                )
                base_utc = dt_util.as_utc(local)
            else:
                raw = get_astral_event_date(self.hass, when["event"], candidate)
                if raw is None:
                    continue
                base_utc = dt_util.as_utc(raw) + timedelta(
                    seconds=float(when.get("offset_s", 0))
                )
            trigger_at = base_utc - timedelta(seconds=offset_s)
            if trigger_at > after:
                return trigger_at
        return None

    @callback
    def _async_fire_schedule(
        self, schedule_id: str, scheduled_for: datetime, generation: int
    ) -> None:
        if self._shutdown or self._generations.get(schedule_id) != generation:
            return
        self._timers.pop(schedule_id, None)
        self.hass.async_create_task(
            self._async_run_scheduled(schedule_id, scheduled_for, generation)
        )

    async def _async_run_scheduled(
        self, schedule_id: str, scheduled_for: datetime, generation: int
    ) -> None:
        if self._shutdown or self._generations.get(schedule_id) != generation:
            return
        schedule = self._get_schedule(schedule_id)
        if schedule is None or not schedule.get("enabled", True):
            self._next_runs.pop(schedule_id, None)
            self._notify()
            return
        status = self._status.setdefault(schedule_id, self._empty_status())
        status["last_scheduled_for"] = scheduled_for.isoformat()
        await self._async_execute_schedule(
            schedule, scheduled_for=scheduled_for, status=status, raise_on_error=False
        )
        if self._shutdown or self._generations.get(schedule_id) != generation:
            return
        current = self._get_schedule(schedule_id)
        if current is not None and current.get("enabled", True):
            await self._arm_schedule(
                current, after=max(dt_util.utcnow(), scheduled_for)
            )
        else:
            self._next_runs.pop(schedule_id, None)
        self._notify()

    async def _async_execute_schedule(
        self,
        schedule: dict[str, Any],
        *,
        scheduled_for: datetime | None,
        status: dict[str, Any],
        raise_on_error: bool,
        manual: bool = False,
    ) -> dict[str, Any] | None:
        now = dt_util.utcnow()
        status["last_triggered_at"] = now.isoformat()
        status["last_sequence_id"] = schedule["sequence_id"]
        status["last_error"] = None
        status["last_result"] = None
        try:
            result = await self.runtime.async_start_sequence(
                schedule["sequence_id"], **self._runtime_kwargs(schedule)
            )
        except Exception as err:
            message = str(err) or err.__class__.__name__
            status["last_result"] = "failed"
            status["last_error"] = message
            status["last_run_id"] = None
            _LOGGER.warning(
                "Schedule '%s' failed to start: %s",
                schedule.get("name", schedule["id"]),
                message,
            )
            self._fire_event(
                schedule,
                scheduled_for=scheduled_for,
                result="failed",
                run=None,
                error=message,
                manual=manual,
            )
            self._notify()
            if raise_on_error:
                if isinstance(err, HomeAssistantError):
                    raise
                raise HomeAssistantError(message) from err
            return None
        run = result["run"]
        status["last_result"] = "started"
        status["last_run_id"] = run["run_id"]
        self._fire_event(
            schedule,
            scheduled_for=scheduled_for,
            result="started",
            run=run,
            error=None,
            manual=manual,
        )
        self._notify()
        return result

    def _fire_event(
        self,
        schedule: dict[str, Any],
        *,
        scheduled_for: datetime | None,
        result: str,
        run: dict[str, Any] | None,
        error: str | None,
        manual: bool,
    ) -> None:
        self.hass.bus.async_fire(
            EVENT_SCHEDULE_TRIGGERED,
            {
                "entry_id": self.runtime.entry.entry_id,
                "schedule_id": schedule["id"],
                "schedule_name": schedule.get("name", schedule["id"]),
                "sequence_id": schedule["sequence_id"],
                "scheduled_for": (
                    scheduled_for.isoformat() if scheduled_for is not None else None
                ),
                "result": result,
                "run_id": run["run_id"] if run is not None else None,
                "error": error,
                "manual": manual,
            },
        )

    async def async_trigger_now(self, schedule_id: str) -> dict[str, Any]:
        """Trigger one schedule immediately without changing its next timer."""
        schedule = self._get_schedule(schedule_id)
        if schedule is None:
            raise HomeAssistantError(f"Unknown schedule '{schedule_id}'")
        if not schedule.get("enabled", True):
            raise HomeAssistantError(f"Schedule '{schedule_id}' is disabled")
        status = self._status.setdefault(schedule_id, self._empty_status())
        result = await self._async_execute_schedule(
            schedule,
            scheduled_for=None,
            status=status,
            raise_on_error=True,
            manual=True,
        )
        if result is None:
            raise HomeAssistantError(f"Schedule '{schedule_id}' did not start a run")
        return result

    def schedule_sensor_state(self, schedule_id: str) -> dict[str, Any]:
        """Return the live state and attributes for a schedule sensor."""
        schedule = self._get_schedule(schedule_id)
        status = self._status.get(schedule_id, self._empty_status())
        next_run = self._next_runs.get(schedule_id)
        enabled = bool(schedule.get("enabled", True)) if schedule else False
        last_run_id = status.get("last_run_id")
        active_state = (
            self.runtime.active_run_state(last_run_id) if last_run_id else None
        )
        record = (
            self.runtime.history_run_by_id(last_run_id)
            if last_run_id is not None and active_state is None
            else None
        )
        last_run_status = active_state or (record.get("status") if record else None)
        if not enabled:
            state = "disabled"
        elif active_state in ("running", "paused"):
            state = active_state
        elif next_run is not None:
            state = "scheduled"
        else:
            state = "idle"
        attributes: dict[str, Any] = {
            "schedule_id": schedule_id,
            "name": schedule.get("name", schedule_id) if schedule else None,
            "enabled": enabled,
            "sequence_id": schedule.get("sequence_id") if schedule else None,
            "next_run": next_run.isoformat() if next_run is not None else None,
            "next_error": self._next_errors.get(schedule_id),
            "last_scheduled_for": status.get("last_scheduled_for"),
            "last_triggered_at": status.get("last_triggered_at"),
            "last_result": status.get("last_result"),
            "last_error": status.get("last_error"),
            "last_run_id": last_run_id,
            "last_run_status": last_run_status,
        }
        return {"state": state, "attributes": attributes}

    def status_payload(self) -> dict[str, Any]:
        """Return schedule state for the panel."""
        payload: dict[str, Any] = {}
        for schedule_id in self._schedules():
            sensor = self.schedule_sensor_state(schedule_id)
            payload[schedule_id] = {**sensor["attributes"], "state": sensor["state"]}
        return payload
