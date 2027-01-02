"""Weather and evapotranspiration calculations for Irrigate."""

from dataclasses import dataclass
from datetime import date, datetime, timedelta
import logging
import math
from typing import TYPE_CHECKING, Any

from homeassistant.const import STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from .hydraulics import area_net_size, compute_zone_metrics

if TYPE_CHECKING:
    from .runtime import IrrigateRuntime

_LOGGER = logging.getLogger(__name__)

_FORECAST_TTL = timedelta(minutes=15)
_EPSILON = 1e-6

_TEMPERATURE_TO_C = {
    "°c": 1.0,
    "ºc": 1.0,
    "c": 1.0,
    "celsius": 1.0,
    "°f": 1.0,
    "ºf": 1.0,
    "f": 1.0,
    "fahrenheit": 1.0,
    "k": 1.0,
    "kelvin": 1.0,
}
_LENGTH_TO_MM = {
    "": 1.0,
    "mm": 1.0,
    "millimeter": 1.0,
    "millimeters": 1.0,
    "cm": 10.0,
    "centimeter": 10.0,
    "centimeters": 10.0,
    "m": 1000.0,
    "meter": 1000.0,
    "meters": 1000.0,
    "in": 25.4,
    "inch": 25.4,
    "inches": 25.4,
    "ft": 304.8,
    "foot": 304.8,
    "feet": 304.8,
}


def extraterrestrial_radiation_mj(latitude_deg: float, day_of_year: int) -> float:
    """Return extraterrestrial radiation Ra in MJ/m²/day (FAO-56)."""
    if not math.isfinite(latitude_deg) or latitude_deg < -90 or latitude_deg > 90:
        raise ValueError("latitude must be between -90 and 90")
    latitude = math.radians(latitude_deg)
    dr = 1.0 + 0.033 * math.cos(2.0 * math.pi / 365.0 * day_of_year)
    declination = 0.409 * math.sin(2.0 * math.pi / 365.0 * day_of_year - 1.39)
    argument = -math.tan(latitude) * math.tan(declination)
    sunset_angle = math.acos(min(1.0, max(-1.0, argument)))
    return (
        (24.0 * 60.0 / math.pi)
        * 0.0820
        * dr
        * (
            sunset_angle * math.sin(latitude) * math.sin(declination)
            + math.cos(latitude) * math.cos(declination) * math.sin(sunset_angle)
        )
    )


def hargreaves_et0_mm(
    tmax_c: float,
    tmin_c: float,
    latitude_deg: float,
    day_of_year: int,
) -> float:
    """Return reference ET0 in mm/day with Hargreaves-Samani."""
    values = (tmax_c, tmin_c, latitude_deg)
    if any(isinstance(value, bool) or not math.isfinite(value) for value in values):
        raise ValueError("temperature and latitude must be finite numbers")
    if tmax_c < tmin_c:
        raise ValueError("maximum temperature cannot be below minimum temperature")
    ra = extraterrestrial_radiation_mj(latitude_deg, day_of_year)
    tmean = (tmax_c + tmin_c) / 2.0
    et0 = 0.0023 * (ra / 2.45) * (tmean + 17.8) * math.sqrt(tmax_c - tmin_c)
    return max(0.0, et0)


def effective_rainfall_mm(rainfall_mm: float, effectiveness: float) -> float:
    """Return the part of daily rainfall that offsets irrigation demand."""
    rainfall = max(0.0, float(rainfall_mm))
    factor = min(1.0, max(0.0, float(effectiveness)))
    return rainfall * factor


def _area_required_depth_mm(
    area: dict[str, Any], et0_mm: float, rain_mm: float
) -> float:
    target = area.get("target_mm_per_day")
    gross = et0_mm if target is None else min(et0_mm, float(target))
    return max(0.0, gross - rain_mm)


def compute_zone_weather_targets(
    config: dict[str, Any],
    *,
    et0_mm: float,
    effective_rain_mm_value: float,
) -> dict[str, dict[str, Any]]:
    """Return per-zone required depth, precipitation rate and runtime."""
    metrics = compute_zone_metrics(config)
    areas_by_id = {area["id"]: area for area in config.get("areas", [])}
    et0 = max(0.0, float(et0_mm))
    rain = max(0.0, float(effective_rain_mm_value))
    result: dict[str, dict[str, Any]] = {}
    for zone in config.get("zones", []):
        zone_id = zone["id"]
        name = zone["name"]
        metric = metrics[zone_id]
        flow = metric["flow_lpm"]
        area_ids = list(metric["area_ids"])
        area_m2 = metric["area_m2"]
        precip = metric["precip_mm_h"]
        errors: list[str] = []
        warnings: list[str] = []

        if flow is None:
            errors.append(f"Zone '{name}' has no flow rate")
        if not area_ids or area_m2 is None or area_m2 <= 0:
            errors.append(f"Zone '{name}' has no linked area geometry")
        if flow is not None and area_m2 is not None and (precip is None or precip <= 0):
            errors.append(f"Zone '{name}' precipitation rate is zero")

        required_mm: float | None = None
        if area_ids and area_m2 is not None and area_m2 > 0:
            weighted_need = 0.0
            total_weight = 0.0
            needs: list[float] = []
            for area_id in area_ids:
                area = areas_by_id[area_id]
                need = _area_required_depth_mm(area, et0, rain)
                needs.append(need)
                weight = area_net_size(area)
                if weight <= _EPSILON:
                    weight = 1.0
                weighted_need += need * weight
                total_weight += weight
            required_mm = weighted_need / total_weight
            if len(needs) > 1 and max(needs) - min(needs) > 0.05:
                warnings.append(
                    f"Zone '{name}' covers areas with different water targets; "
                    "using the area-weighted average"
                )

        duration_s: float | None = None
        if required_mm is not None and precip is not None and precip > 0:
            duration_s = required_mm / precip * 3600.0
            max_runtime = zone.get("max_runtime_s")
            if max_runtime is not None and duration_s > float(max_runtime) + _EPSILON:
                warnings.append(
                    f"Zone '{name}' weather runtime was capped at its maximum of "
                    f"{float(max_runtime):.0f}s (calculated {duration_s:.0f}s)"
                )
                duration_s = float(max_runtime)

        result[zone_id] = {
            "zone_id": zone_id,
            "zone_name": name,
            "flow_lpm": flow,
            "area_ids": area_ids,
            "area_m2": area_m2,
            "precip_mm_h": precip,
            "required_mm": (round(required_mm, 3) if required_mm is not None else None),
            "duration_s": round(duration_s, 3) if duration_s is not None else None,
            "error": "; ".join(errors) if errors else None,
            "warning": "; ".join(warnings) if warnings else None,
        }
    return result


def _normalize_unit(unit: str | None) -> str:
    return (unit or "").strip().lower().replace(" ", "")


def convert_temperature_c(value: Any, unit: str | None) -> float | None:
    """Convert a temperature reading to Celsius."""
    try:
        number = float(value)
    except TypeError, ValueError:
        return None
    if not math.isfinite(number):
        return None
    normalized = _normalize_unit(unit) or "°c"
    if normalized not in _TEMPERATURE_TO_C:
        return None
    if normalized in {"°f", "ºf", "f", "fahrenheit"}:
        return (number - 32.0) * 5.0 / 9.0
    if normalized in {"k", "kelvin"}:
        return number - 273.15
    return number


def convert_precipitation_mm(value: Any, unit: str | None) -> float | None:
    """Convert a daily rainfall amount or ET depth to millimetres."""
    try:
        number = float(value)
    except TypeError, ValueError:
        return None
    if not math.isfinite(number) or number < 0:
        return None
    normalized = _normalize_unit(unit)
    for suffix in ("/d", "/day", "perday"):
        if normalized.endswith(suffix):
            normalized = normalized[: -len(suffix)]
            break
    if normalized not in _LENGTH_TO_MM:
        return None
    return number * _LENGTH_TO_MM[normalized]


@dataclass(slots=True)
class _ForecastCache:
    """Cached daily forecast for one weather entity."""

    fetched_at: datetime
    local_date: date
    forecast: dict[str, Any] | None
    error: str | None


class IrrigateWeather:
    """Collect weather inputs and calculate ET-driven runtimes."""

    def __init__(self, hass: HomeAssistant, runtime: IrrigateRuntime) -> None:
        """Initialize weather calculations."""
        self.hass = hass
        self.runtime = runtime
        self._forecast_cache: dict[str, _ForecastCache] = {}
        self._last_snapshot: dict[str, Any] | None = None

    def _config(self) -> dict[str, Any]:
        config = self.runtime.config.get("weather")
        return config if isinstance(config, dict) else {}

    def invalidate(self) -> None:
        """Clear cached forecast and snapshot data."""
        self._forecast_cache.clear()
        self._last_snapshot = None

    def _read_sensor(self, entity_id: str) -> tuple[float | None, str, str | None]:
        state = self.hass.states.get(entity_id)
        if state is None:
            return None, "", f"{entity_id} does not exist"
        if state.state in (STATE_UNAVAILABLE, STATE_UNKNOWN):
            return None, "", f"{entity_id} is {state.state}"
        try:
            value = float(state.state)
        except TypeError, ValueError:
            return None, "", f"{entity_id} is not numeric"
        if not math.isfinite(value):
            return None, "", f"{entity_id} is not finite"
        unit = str(state.attributes.get("unit_of_measurement") or "")
        return value, unit, None

    def _read_temperature_sensor(
        self, entity_id: str
    ) -> tuple[float | None, str | None]:
        value, unit, error = self._read_sensor(entity_id)
        if error is not None:
            return None, error
        converted = convert_temperature_c(value, unit)
        if converted is None:
            return None, f"{entity_id} has unsupported temperature unit '{unit}'"
        return converted, None

    def _read_et_sensor(self, entity_id: str) -> tuple[float | None, str | None]:
        value, unit, error = self._read_sensor(entity_id)
        if error is not None:
            return None, error
        converted = convert_precipitation_mm(value, unit)
        if converted is None:
            return None, f"{entity_id} has unsupported ET unit '{unit}'"
        return converted, None

    def _read_rainfall_sensor(self, entity_id: str) -> tuple[float | None, str | None]:
        value, unit, error = self._read_sensor(entity_id)
        if error is not None:
            return None, error
        converted = convert_precipitation_mm(value, unit)
        if converted is None:
            normalized = _normalize_unit(unit)
            if normalized.endswith("/h"):
                return (
                    None,
                    f"{entity_id} reports a rainfall rate ('{unit}'); "
                    "configure a daily rainfall total sensor",
                )
            return None, f"{entity_id} has unsupported rainfall unit '{unit}'"
        return converted, None

    async def async_snapshot(self) -> dict[str, Any]:
        """Return a fresh weather and ET snapshot for the runtime config."""
        config = self._config()
        if config.get("enabled", True):
            entity_id = config.get("weather_entity")
            if isinstance(entity_id, str) and entity_id:
                await self._async_forecast(entity_id)
        snapshot = self._build_snapshot()
        self._last_snapshot = snapshot
        return snapshot

    def sync_snapshot(self) -> dict[str, Any]:
        """Return the last snapshot, or build one from cached inputs."""
        if self._last_snapshot is None:
            self._last_snapshot = self._build_snapshot()
        return self._last_snapshot

    def _sync_forecast(
        self, entity_id: str
    ) -> tuple[dict[str, Any] | None, str | None]:
        now = dt_util.utcnow()
        local_date = dt_util.as_local(now).date()
        cached = self._forecast_cache.get(entity_id)
        if (
            cached is not None
            and cached.local_date == local_date
            and now - cached.fetched_at < _FORECAST_TTL
        ):
            return cached.forecast, cached.error
        return None, f"Daily forecast for {entity_id} has not been loaded yet"

    async def _async_forecast(
        self, entity_id: str
    ) -> tuple[dict[str, Any] | None, str | None]:
        now = dt_util.utcnow()
        local_date = dt_util.as_local(now).date()
        cached = self._forecast_cache.get(entity_id)
        if (
            cached is not None
            and cached.local_date == local_date
            and now - cached.fetched_at < _FORECAST_TTL
        ):
            return cached.forecast, cached.error

        forecast: dict[str, Any] | None = None
        error: str | None = None
        state = self.hass.states.get(entity_id)
        if state is None:
            error = f"Weather entity {entity_id} does not exist"
        elif state.state in (STATE_UNAVAILABLE, STATE_UNKNOWN):
            error = f"Weather entity {entity_id} is {state.state}"
        elif not self.hass.services.has_service("weather", "get_forecasts"):
            error = "Weather daily forecast service is unavailable"
        else:
            try:
                response = await self.hass.services.async_call(
                    "weather",
                    "get_forecasts",
                    {"type": "daily"},
                    target={"entity_id": entity_id},
                    blocking=True,
                    return_response=True,
                )
            except Exception as err:
                _LOGGER.debug(
                    "Failed fetching daily forecast for %s", entity_id, exc_info=True
                )
                error = f"Weather forecast for {entity_id} is unavailable: {err}"
            else:
                entries = self._extract_forecast_entries(response, entity_id)
                entry = self._select_forecast_entry(entries, local_date)
                if entry is None:
                    error = f"Weather entity {entity_id} returned no daily forecast"
                else:
                    forecast = self._parse_forecast_entry(entry, state)
                    if forecast is None:
                        error = (
                            f"Weather entity {entity_id} forecast has no temperatures"
                        )

        self._forecast_cache[entity_id] = _ForecastCache(
            fetched_at=now,
            local_date=local_date,
            forecast=forecast,
            error=error,
        )
        return forecast, error

    @staticmethod
    def _extract_forecast_entries(
        response: Any, entity_id: str
    ) -> list[dict[str, Any]]:
        if not isinstance(response, dict):
            return []
        payload: Any = response.get(entity_id, response)
        if isinstance(payload, dict):
            payload = payload.get("forecast")
        if not isinstance(payload, list):
            return []
        return [entry for entry in payload if isinstance(entry, dict)]

    @staticmethod
    def _select_forecast_entry(
        entries: list[dict[str, Any]], local_date: date
    ) -> dict[str, Any] | None:
        if not entries:
            return None
        future: list[tuple[date, dict[str, Any]]] = []
        for entry in entries:
            raw_date = entry.get("datetime")
            entry_date: date | None = None
            if isinstance(raw_date, datetime):
                entry_date = dt_util.as_local(raw_date).date()
            elif isinstance(raw_date, str):
                parsed = dt_util.parse_datetime(raw_date)
                if parsed is not None:
                    entry_date = dt_util.as_local(parsed).date()
                else:
                    try:
                        entry_date = date.fromisoformat(raw_date[:10])
                    except ValueError:
                        entry_date = None
            if entry_date == local_date:
                return entry
            if entry_date is not None and entry_date > local_date:
                future.append((entry_date, entry))
        if future:
            future.sort(key=lambda item: item[0])
            return future[0][1]
        return entries[0]

    def _parse_forecast_entry(
        self, entry: dict[str, Any], state: Any
    ) -> dict[str, Any] | None:
        units = self.hass.config.units
        temperature_unit = (
            state.attributes.get("temperature_unit")
            or state.attributes.get("unit_of_measurement")
            or getattr(units, "temperature_unit", "°C")
        )
        precipitation_unit = state.attributes.get("precipitation_unit") or getattr(
            units, "accumulated_precipitation_unit", "mm"
        )
        tmax = convert_temperature_c(entry.get("temperature"), temperature_unit)
        tmin = convert_temperature_c(entry.get("templow"), temperature_unit)
        rainfall = convert_precipitation_mm(
            entry.get("precipitation"), precipitation_unit
        )
        return {
            "temperature_max_c": tmax,
            "temperature_min_c": tmin,
            "rainfall_mm": rainfall,
        }

    def _unavailable_zones(self, config: dict[str, Any], error: str) -> dict[str, Any]:
        return {
            zone["id"]: {
                "zone_id": zone["id"],
                "zone_name": zone["name"],
                "flow_lpm": None,
                "area_ids": [],
                "area_m2": None,
                "precip_mm_h": None,
                "required_mm": None,
                "duration_s": None,
                "error": error,
                "warning": None,
            }
            for zone in config.get("zones", [])
        }

    def _resolve_reference_et(
        self, config: dict[str, Any], warnings: list[str]
    ) -> tuple[float | None, str | None]:
        entity_id = config.get("reference_et_entity")
        if not isinstance(entity_id, str) or not entity_id:
            return None, None
        value, error = self._read_et_sensor(entity_id)
        if error:
            warnings.append(error)
            return None, None
        return value, "reference_et_sensor" if value is not None else None

    def _resolve_temperatures(
        self,
        config: dict[str, Any],
        forecast: dict[str, Any] | None,
        warnings: list[str],
    ) -> tuple[float | None, float | None]:
        tmax_c: float | None = (
            forecast.get("temperature_max_c") if forecast is not None else None
        )
        tmin_c: float | None = (
            forecast.get("temperature_min_c") if forecast is not None else None
        )
        max_entity = config.get("max_temperature_entity")
        if isinstance(max_entity, str) and max_entity:
            value, error = self._read_temperature_sensor(max_entity)
            if error:
                warnings.append(error)
            elif value is not None:
                tmax_c = value
        min_entity = config.get("min_temperature_entity")
        if isinstance(min_entity, str) and min_entity:
            value, error = self._read_temperature_sensor(min_entity)
            if error:
                warnings.append(error)
            elif value is not None:
                tmin_c = value
        if tmax_c is not None and tmin_c is not None and tmax_c < tmin_c:
            warnings.append(
                "Maximum temperature is below minimum temperature; swapping the values"
            )
            tmax_c, tmin_c = tmin_c, tmax_c
        return tmax_c, tmin_c

    def _resolve_rainfall(
        self,
        config: dict[str, Any],
        forecast: dict[str, Any] | None,
        warnings: list[str],
    ) -> tuple[float, str]:
        rainfall_entity = config.get("rainfall_entity")
        if isinstance(rainfall_entity, str) and rainfall_entity:
            value, error = self._read_rainfall_sensor(rainfall_entity)
            if error:
                warnings.append(error)
            elif value is not None:
                return value, "sensor"
        if forecast is not None:
            forecast_rain = forecast.get("rainfall_mm")
            if forecast_rain is not None:
                return float(forecast_rain), "forecast"
        if isinstance(rainfall_entity, str) and rainfall_entity:
            warnings.append(
                "Rainfall is unavailable; assuming 0 mm of rain for this calculation"
            )
        return 0.0, "none"

    def _resolve_et0(
        self,
        reference: tuple[float | None, str | None],
        tmax_c: float | None,
        tmin_c: float | None,
        latitude: Any,
        day_of_year: int,
        inputs: dict[str, Any],
        warnings: list[str],
    ) -> tuple[float | None, str | None]:
        et0_mm, method = reference
        if et0_mm is not None:
            return et0_mm, method
        if tmax_c is None or tmin_c is None:
            return None, None
        if not isinstance(latitude, int | float) or isinstance(latitude, bool):
            warnings.append("Home Assistant latitude is not configured")
            return None, None
        try:
            et0 = hargreaves_et0_mm(tmax_c, tmin_c, float(latitude), day_of_year)
        except ValueError as err:
            warnings.append(f"ET calculation failed: {err}")
            return None, None
        inputs["extraterrestrial_radiation_mj"] = round(
            extraterrestrial_radiation_mj(float(latitude), day_of_year), 3
        )
        return et0, "hargreaves"

    def _build_snapshot(self) -> dict[str, Any]:
        now = dt_util.utcnow()
        local_date = dt_util.as_local(now).date()
        day_of_year = local_date.timetuple().tm_yday
        config = self._config()
        enabled = bool(config.get("enabled", True))
        warnings: list[str] = []
        inputs: dict[str, Any] = {
            "weather_entity": config.get("weather_entity"),
            "reference_et_entity": config.get("reference_et_entity"),
            "min_temperature_entity": config.get("min_temperature_entity"),
            "max_temperature_entity": config.get("max_temperature_entity"),
            "rainfall_entity": config.get("rainfall_entity"),
            "temperature_min_c": None,
            "temperature_max_c": None,
            "temperature_mean_c": None,
            "latitude_deg": None,
            "day_of_year": day_of_year,
            "extraterrestrial_radiation_mj": None,
        }
        snapshot: dict[str, Any] = {
            "available": False,
            "enabled": enabled,
            "error": None,
            "method": None,
            "computed_at": now.isoformat(),
            "et0_mm": None,
            "rainfall_mm": None,
            "rainfall_source": "none",
            "rainfall_effectiveness": float(config.get("rainfall_effectiveness", 0.8)),
            "effective_rain_mm": None,
            "inputs": inputs,
            "warnings": warnings,
            "zones": {},
        }
        if not enabled:
            error = "Weather and ET calculations are disabled in the configuration."
            snapshot["error"] = error
            snapshot["zones"] = self._unavailable_zones(self.runtime.config, error)
            return snapshot

        forecast: dict[str, Any] | None = None
        weather_entity = config.get("weather_entity")
        if isinstance(weather_entity, str) and weather_entity:
            forecast, forecast_error = self._sync_forecast(weather_entity)
            if forecast_error:
                warnings.append(forecast_error)

        reference = self._resolve_reference_et(config, warnings)
        tmax_c, tmin_c = self._resolve_temperatures(config, forecast, warnings)
        if tmax_c is not None and tmin_c is not None:
            inputs["temperature_max_c"] = round(tmax_c, 2)
            inputs["temperature_min_c"] = round(tmin_c, 2)
            inputs["temperature_mean_c"] = round((tmax_c + tmin_c) / 2.0, 2)
        latitude = getattr(self.hass.config, "latitude", None)
        if isinstance(latitude, int | float) and not isinstance(latitude, bool):
            inputs["latitude_deg"] = float(latitude)
        et0_mm, method = self._resolve_et0(
            reference,
            tmax_c,
            tmin_c,
            latitude,
            day_of_year,
            inputs,
            warnings,
        )
        rainfall_mm, rainfall_source = self._resolve_rainfall(
            config, forecast, warnings
        )
        effectiveness = min(
            1.0, max(0.0, float(config.get("rainfall_effectiveness", 0.8)))
        )
        effective_rain = effective_rainfall_mm(rainfall_mm, effectiveness)
        snapshot["rainfall_mm"] = round(rainfall_mm, 3)
        snapshot["rainfall_source"] = rainfall_source
        snapshot["rainfall_effectiveness"] = effectiveness
        snapshot["effective_rain_mm"] = round(effective_rain, 3)

        if et0_mm is None:
            error = (
                "Reference ET is unavailable: configure a reference ET sensor, "
                "min/max temperature sensors, or a daily weather forecast"
            )
            snapshot["error"] = error
            snapshot["zones"] = self._unavailable_zones(self.runtime.config, error)
            return snapshot

        snapshot["available"] = True
        snapshot["method"] = method
        snapshot["et0_mm"] = round(et0_mm, 3)
        snapshot["zones"] = compute_zone_weather_targets(
            self.runtime.config,
            et0_mm=et0_mm,
            effective_rain_mm_value=effective_rain,
        )
        return snapshot
