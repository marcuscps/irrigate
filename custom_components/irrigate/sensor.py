"""Sequence and schedule state sensors for Irrigate."""

from typing import TYPE_CHECKING, Any

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .const import DOMAIN
from .runtime import IrrigateRuntime

if TYPE_CHECKING:
    from . import IrrigateConfigEntry

PARALLEL_UPDATES = 0

_SEQUENCE_STATES = ["idle", "running", "paused"]
_SCHEDULE_STATES = ["idle", "scheduled", "running", "paused", "disabled"]


class IrrigateSequenceSensor(SensorEntity):
    """Expose the live state and run metadata for a sequence."""

    _attr_has_entity_name = False
    _attr_should_poll = False
    _attr_device_class = SensorDeviceClass.ENUM
    _attr_options = _SEQUENCE_STATES
    _attr_icon = "mdi:sprinkler-variant"

    def __init__(self, runtime: IrrigateRuntime, sequence_id: str, name: str) -> None:
        """Initialize the sequence sensor."""
        self._runtime = runtime
        self._sequence_id = sequence_id
        self._attr_unique_id = f"{runtime.entry.entry_id}_{sequence_id}"
        self._attr_name = name

    async def async_added_to_hass(self) -> None:
        """Subscribe to runtime changes."""
        self.async_on_remove(self._runtime.add_listener(self._async_runtime_updated))

    @callback
    def _async_runtime_updated(self) -> None:
        self.async_write_ha_state()

    def update_name(self, name: str) -> None:
        """Update the displayed sequence name."""
        if self._attr_name == name:
            return
        self._attr_name = name
        if self.hass is not None and self.entity_id:
            self.async_write_ha_state()

    @property
    def native_value(self) -> str:
        """Return idle, running or paused."""
        return self._runtime.sequence_sensor_state(self._sequence_id)["state"]

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Return live run details and last-run summary."""
        return self._runtime.sequence_sensor_state(self._sequence_id)["attributes"]


class IrrigateScheduleSensor(SensorEntity):
    """Expose the next and last run for a schedule."""

    _attr_has_entity_name = False
    _attr_should_poll = False
    _attr_device_class = SensorDeviceClass.ENUM
    _attr_options = _SCHEDULE_STATES
    _attr_icon = "mdi:calendar-clock"

    def __init__(self, runtime: IrrigateRuntime, schedule_id: str, name: str) -> None:
        """Initialize the schedule sensor."""
        self._runtime = runtime
        self._schedule_id = schedule_id
        self._attr_unique_id = f"{runtime.entry.entry_id}_schedule_{schedule_id}"
        self._attr_name = name

    async def async_added_to_hass(self) -> None:
        """Subscribe to runtime and scheduler changes."""
        self.async_on_remove(self._runtime.add_listener(self._async_updated))
        self.async_on_remove(self._runtime.scheduler.add_listener(self._async_updated))

    @callback
    def _async_updated(self) -> None:
        self.async_write_ha_state()

    def update_name(self, name: str) -> None:
        """Update the displayed schedule name."""
        if self._attr_name == name:
            return
        self._attr_name = name
        if self.hass is not None and self.entity_id:
            self.async_write_ha_state()

    @property
    def native_value(self) -> str:
        """Return the schedule state."""
        return self._runtime.scheduler.schedule_sensor_state(self._schedule_id)["state"]

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Return next run and last trigger details."""
        return self._runtime.scheduler.schedule_sensor_state(self._schedule_id)[
            "attributes"
        ]


async def _async_remove_sensor(hass: HomeAssistant, sensor: SensorEntity) -> None:
    registry = er.async_get(hass)
    if entity_id := registry.async_get_entity_id(
        "sensor", DOMAIN, sensor.unique_id or ""
    ):
        registry.async_remove(entity_id)
    if sensor.hass is not None:
        await sensor.async_remove(force_remove=True)


async def async_setup_entry(
    hass: HomeAssistant,
    entry: IrrigateConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Create sensors for sequences and schedules and sync on config changes."""
    runtime: IrrigateRuntime = entry.runtime_data.runtime
    sequence_sensors: dict[str, IrrigateSequenceSensor] = {}
    schedule_sensors: dict[str, IrrigateScheduleSensor] = {}

    @callback
    def _sync() -> None:
        desired_sequences = {
            sequence["id"]: sequence.get("name", sequence["id"])
            for sequence in runtime.config.get("sequences", [])
        }
        for sequence_id in list(sequence_sensors):
            if sequence_id not in desired_sequences:
                sensor = sequence_sensors.pop(sequence_id)
                hass.async_create_task(_async_remove_sensor(hass, sensor))
        desired_schedules = {
            schedule["id"]: schedule.get("name", schedule["id"])
            for schedule in runtime.config.get("schedules", [])
        }
        for schedule_id in list(schedule_sensors):
            if schedule_id not in desired_schedules:
                sensor = schedule_sensors.pop(schedule_id)
                hass.async_create_task(_async_remove_sensor(hass, sensor))

        new_entities: list[SensorEntity] = []
        for sequence_id, name in desired_sequences.items():
            if (sensor := sequence_sensors.get(sequence_id)) is not None:
                sensor.update_name(name)
                continue
            sensor = IrrigateSequenceSensor(runtime, sequence_id, name)
            sequence_sensors[sequence_id] = sensor
            new_entities.append(sensor)
        for schedule_id, name in desired_schedules.items():
            if (sensor := schedule_sensors.get(schedule_id)) is not None:
                sensor.update_name(name)
                continue
            sensor = IrrigateScheduleSensor(runtime, schedule_id, name)
            schedule_sensors[schedule_id] = sensor
            new_entities.append(sensor)
        if new_entities:
            async_add_entities(new_entities)

    _sync()
    entry.async_on_unload(runtime.add_config_listener(_sync))
