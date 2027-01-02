"""Configuration schema and validation for Irrigate.

This module is deliberately free of Home Assistant imports so the schema and
normalisation rules can be unit tested in isolation.
"""

import math
import re
from typing import Any, NoReturn

import probatio

CONFIG_VERSION = 1

_ID_RE = re.compile(r"^[a-z0-9][a-z0-9_-]*$")
_ENTITY_ID_RE = re.compile(r"^[a-z_]+\.[a-z0-9_]+$")
_TIME_RE = re.compile(r"^([01]\d|2[0-3]):([0-5]\d)$")
_COLOR_RE = re.compile(r"^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$")

_MONTHS = {
    "jan": 1,
    "feb": 2,
    "mar": 3,
    "apr": 4,
    "may": 5,
    "jun": 6,
    "jul": 7,
    "aug": 8,
    "sep": 9,
    "oct": 10,
    "nov": 11,
    "dec": 12,
}
_WEEKDAYS = {
    "mon": 0,
    "tue": 1,
    "wed": 2,
    "thu": 3,
    "fri": 4,
    "sat": 5,
    "sun": 6,
}

_UNSET = object()
_MAX_SEQUENCE_DEPTH = 12


def empty_config() -> dict[str, Any]:
    """Return an empty, valid configuration document."""
    return {
        "version": CONFIG_VERSION,
        "zones": [],
        "areas": [],
        "controllers": [],
        "sequences": [],
        "schedules": [],
        "hydraulics": {"nodes": [], "edges": []},
        "weather": {
            "enabled": True,
            "weather_entity": None,
            "reference_et_entity": None,
            "min_temperature_entity": None,
            "max_temperature_entity": None,
            "rainfall_entity": None,
            "rainfall_effectiveness": 0.8,
        },
    }


def _fail(path: list[str], message: str) -> NoReturn:
    raise probatio.Invalid(message, path=path)


def format_invalid(err: probatio.Invalid) -> str:
    """Format a probatio error as a readable path/message pair."""
    if err.path:
        path = ".".join(str(part) for part in err.path)
        return f"{path}: {err.msg}"
    return err.msg


def _object(value: Any, path: list[str]) -> dict[str, Any]:
    if not isinstance(value, dict):
        _fail(path, "expected an object")
    return value


def _list(value: Any, path: list[str]) -> list[Any]:
    if value is None:
        return []
    if not isinstance(value, list):
        _fail(path, "expected a list")
    return value


def _check_keys(obj: dict[str, Any], allowed: set[str], path: list[str]) -> None:
    for key in obj:
        if key not in allowed:
            _fail([*path, str(key)], "unknown key")


def _id(
    obj: dict[str, Any],
    key: str,
    path: list[str],
    *,
    required: bool = True,
    default: str | None = None,
) -> str | None:
    value = obj.get(key, _UNSET)
    if value is _UNSET or value is None:
        if required:
            _fail([*path, key], "is required")
        return default
    if not isinstance(value, str) or not _ID_RE.match(value):
        _fail([*path, key], "must match [a-z0-9][a-z0-9_-]*")
    return value


def _string(
    obj: dict[str, Any],
    key: str,
    path: list[str],
    *,
    required: bool = False,
    default: str | None = None,
) -> str | None:
    value = obj.get(key, _UNSET)
    if value is _UNSET or value is None:
        if required:
            _fail([*path, key], "is required")
        return default
    if not isinstance(value, str) or not value.strip():
        _fail([*path, key], "must be a non-empty string")
    return value.strip()


def _bool(obj: dict[str, Any], key: str, path: list[str], *, default: bool) -> bool:
    value = obj.get(key, default)
    if not isinstance(value, bool):
        _fail([*path, key], "must be true or false")
    return value


def _number(
    obj: dict[str, Any],
    key: str,
    path: list[str],
    *,
    required: bool = False,
    default: float | None = None,
    minimum: float | None = None,
    exclusive_minimum: float | None = None,
    maximum: float | None = None,
    integer: bool = False,
) -> float | int | None:
    value = obj.get(key, _UNSET)
    if value is _UNSET or value is None:
        if required:
            _fail([*path, key], "is required")
        return default
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        _fail([*path, key], "must be a number")
    value = float(value)
    if not math.isfinite(value):
        _fail([*path, key], "must be a finite number")
    if integer:
        if not value.is_integer():
            _fail([*path, key], "must be an integer")
        value = int(value)
    if minimum is not None and value < minimum:
        _fail([*path, key], f"must be >= {minimum}")
    if exclusive_minimum is not None and value <= exclusive_minimum:
        _fail([*path, key], f"must be > {exclusive_minimum}")
    if maximum is not None and value > maximum:
        _fail([*path, key], f"must be <= {maximum}")
    return value


def _point(value: Any, path: list[str]) -> list[float]:
    if not isinstance(value, (list, tuple)) or len(value) != 2:
        _fail(path, "must be a pair [x, y]")
    result: list[float] = []
    for index, coord in enumerate(value):
        if isinstance(coord, bool) or not isinstance(coord, (int, float)):
            _fail([*path, str(index)], "must be a number")
        coord = float(coord)
        if not math.isfinite(coord):
            _fail([*path, str(index)], "must be a finite number")
        result.append(coord)
    return result


def _normalize_emitter(value: Any, path: list[str]) -> dict[str, Any]:
    obj = _object(value, path)
    emitter_type = obj.get("type", "sector")
    if emitter_type not in ("sector", "rect", "drip"):
        _fail([*path, "type"], "must be 'sector', 'rect' or 'drip'")

    flow = _number(obj, "flow_lpm", path, required=True, minimum=0, maximum=100000)
    area_id = _id(obj, "area_id", path, required=False)
    result: dict[str, Any] = {
        "type": emitter_type,
        "flow_lpm": flow,
        "area_id": area_id,
    }

    if emitter_type == "sector":
        _check_keys(
            obj,
            {
                "type",
                "flow_lpm",
                "area_id",
                "position",
                "radius",
                "sweep_deg",
                "azimuth_deg",
            },
            path,
        )
        if "position" not in obj:
            _fail([*path, "position"], "is required for sector emitters")
        result["position"] = _point(obj["position"], [*path, "position"])
        result["radius"] = _number(
            obj, "radius", path, required=True, exclusive_minimum=0, maximum=1000
        )
        result["sweep_deg"] = _number(
            obj, "sweep_deg", path, default=360, exclusive_minimum=0, maximum=360
        )
        result["azimuth_deg"] = _number(
            obj, "azimuth_deg", path, default=0, minimum=-360, maximum=720
        )
    elif emitter_type == "rect":
        _check_keys(
            obj,
            {
                "type",
                "flow_lpm",
                "area_id",
                "position",
                "width",
                "length",
                "rotation_deg",
            },
            path,
        )
        if "position" not in obj:
            _fail([*path, "position"], "is required for rect emitters")
        result["position"] = _point(obj["position"], [*path, "position"])
        result["width"] = _number(
            obj, "width", path, required=True, exclusive_minimum=0, maximum=1000
        )
        result["length"] = _number(
            obj, "length", path, required=True, exclusive_minimum=0, maximum=1000
        )
        result["rotation_deg"] = _number(
            obj, "rotation_deg", path, default=0, minimum=-360, maximum=720
        )
    else:  # drip
        _check_keys(obj, {"type", "flow_lpm", "area_id", "position"}, path)
        result["position"] = _point(
            obj.get("position", [0, 0]),
            [*path, "position"],
        )

    return result


def _normalize_zone(value: Any, path: list[str]) -> dict[str, Any]:
    obj = _object(value, path)
    _check_keys(
        obj,
        {
            "id",
            "name",
            "entity_id",
            "flow_entity_id",
            "controller_id",
            "supply_node",
            "allow_manual",
            "max_runtime_s",
            "flow_lpm",
            "emitters",
        },
        path,
    )
    zone_id = _id(obj, "id", path)
    name = _string(obj, "name", path, default=zone_id)
    entity_id = _string(obj, "entity_id", path, required=True)
    assert entity_id is not None
    if not _ENTITY_ID_RE.match(entity_id):
        _fail([*path, "entity_id"], "must look like domain.entity_id")
    flow_entity_id = _string(obj, "flow_entity_id", path)
    if flow_entity_id is not None and not _ENTITY_ID_RE.match(flow_entity_id):
        _fail([*path, "flow_entity_id"], "must look like domain.entity_id")

    emitters = [
        _normalize_emitter(emitter, [*path, "emitters", str(index)])
        for index, emitter in enumerate(_list(obj.get("emitters"), [*path, "emitters"]))
    ]
    if emitters and obj.get("flow_lpm") is not None and len(emitters) > 0:
        emitter_total = sum(e["flow_lpm"] for e in emitters)
        explicit = _number(obj, "flow_lpm", path, minimum=0, maximum=100000)
        if explicit is not None and abs(explicit - emitter_total) > 1e-6:
            _fail(
                [*path, "flow_lpm"],
                "cannot differ from the sum of emitter flows when emitters are configured",
            )

    return {
        "id": zone_id,
        "name": name,
        "entity_id": entity_id,
        "flow_entity_id": flow_entity_id,
        "controller_id": _id(obj, "controller_id", path, required=False),
        "supply_node": _id(obj, "supply_node", path, required=False),
        "allow_manual": _bool(obj, "allow_manual", path, default=True),
        "max_runtime_s": _number(obj, "max_runtime_s", path, minimum=0, maximum=604800),
        "flow_lpm": _number(obj, "flow_lpm", path, minimum=0, maximum=100000),
        "emitters": emitters,
    }


def _color(obj: dict[str, Any], key: str, path: list[str]) -> str | None:
    value = obj.get(key, _UNSET)
    if value is _UNSET or value is None:
        return None
    if not isinstance(value, str) or not _COLOR_RE.match(value):
        _fail([*path, key], "must be a hex colour like '#1565c0'")
    return value.lower()


def _normalize_shape(value: Any, path: list[str]) -> dict[str, Any]:
    shape_obj = _object(value, path)
    shape_type = shape_obj.get("type")
    if shape_type == "rect":
        _check_keys(
            shape_obj,
            {"type", "x", "y", "width", "height", "rotation_deg"},
            path,
        )
        return {
            "type": "rect",
            "x": _number(shape_obj, "x", path, default=0),
            "y": _number(shape_obj, "y", path, default=0),
            "width": _number(
                shape_obj,
                "width",
                path,
                required=True,
                exclusive_minimum=0,
                maximum=10000,
            ),
            "height": _number(
                shape_obj,
                "height",
                path,
                required=True,
                exclusive_minimum=0,
                maximum=10000,
            ),
            "rotation_deg": _number(
                shape_obj,
                "rotation_deg",
                path,
                default=0,
                minimum=-360,
                maximum=720,
            ),
        }
    if shape_type == "circle":
        _check_keys(
            shape_obj,
            {"type", "x", "y", "radius", "sweep_deg", "azimuth_deg"},
            path,
        )
        return {
            "type": "circle",
            "x": _number(shape_obj, "x", path, default=0),
            "y": _number(shape_obj, "y", path, default=0),
            "radius": _number(
                shape_obj,
                "radius",
                path,
                required=True,
                exclusive_minimum=0,
                maximum=1000,
            ),
            "sweep_deg": _number(
                shape_obj,
                "sweep_deg",
                path,
                default=360,
                exclusive_minimum=0,
                maximum=360,
            ),
            "azimuth_deg": _number(
                shape_obj, "azimuth_deg", path, default=0, minimum=-360, maximum=720
            ),
        }
    if shape_type == "polygon":
        _check_keys(shape_obj, {"type", "points"}, path)
        points_raw = shape_obj.get("points")
        if not isinstance(points_raw, list) or len(points_raw) < 3:
            _fail([*path, "points"], "must contain at least 3 points")
        return {
            "type": "polygon",
            "points": [
                _point(point, [*path, "points", str(index)])
                for index, point in enumerate(points_raw)
            ],
        }
    _fail([*path, "type"], "must be 'rect', 'circle' or 'polygon'")


def _normalize_subarea(value: Any, path: list[str]) -> dict[str, Any]:
    obj = _object(value, path)
    _check_keys(obj, {"name", "color", "shape"}, path)
    return {
        "name": _string(obj, "name", path),
        "color": _color(obj, "color", path),
        "shape": _normalize_shape(obj.get("shape"), [*path, "shape"]),
    }


def _normalize_area(value: Any, path: list[str]) -> dict[str, Any]:
    obj = _object(value, path)
    _check_keys(
        obj,
        {"id", "name", "color", "shape", "cutouts", "subareas", "target_mm_per_day"},
        path,
    )
    area_id = _id(obj, "id", path)
    name = _string(obj, "name", path, default=area_id)
    shape = _normalize_shape(obj.get("shape"), [*path, "shape"])
    subareas = [
        _normalize_subarea(subarea, [*path, "subareas", str(index)])
        for index, subarea in enumerate(_list(obj.get("subareas"), [*path, "subareas"]))
    ]
    cutouts = [
        _normalize_shape(cutout, [*path, "cutouts", str(index)])
        for index, cutout in enumerate(_list(obj.get("cutouts"), [*path, "cutouts"]))
    ]
    return {
        "id": area_id,
        "name": name,
        "color": _color(obj, "color", path),
        "shape": shape,
        "subareas": subareas,
        "cutouts": cutouts,
        "target_mm_per_day": _number(
            obj, "target_mm_per_day", path, exclusive_minimum=0, maximum=1000
        ),
    }


def _normalize_controller(value: Any, path: list[str]) -> dict[str, Any]:
    obj = _object(value, path)
    _check_keys(
        obj,
        {
            "id",
            "name",
            "master_valve",
            "preamble_s",
            "postamble_s",
            "inter_zone_delay_s",
            "max_parallel_zones",
            "supply_node",
        },
        path,
    )
    controller_id = _id(obj, "id", path)
    master = _string(obj, "master_valve", path)
    if master is not None and not _ENTITY_ID_RE.match(master):
        _fail([*path, "master_valve"], "must look like domain.entity_id")
    max_parallel = _number(
        obj, "max_parallel_zones", path, minimum=1, maximum=1000, integer=True
    )
    return {
        "id": controller_id,
        "name": _string(obj, "name", path, default=controller_id),
        "master_valve": master,
        "preamble_s": _number(
            obj, "preamble_s", path, default=0, minimum=0, maximum=3600
        ),
        "postamble_s": _number(
            obj, "postamble_s", path, default=0, minimum=0, maximum=3600
        ),
        "inter_zone_delay_s": _number(
            obj, "inter_zone_delay_s", path, default=0, minimum=0, maximum=86400
        ),
        "max_parallel_zones": max_parallel,
        "supply_node": _id(obj, "supply_node", path, required=False),
    }


def _normalize_sequence_node(
    value: Any, path: list[str], depth: int = 0
) -> dict[str, Any]:
    if depth > _MAX_SEQUENCE_DEPTH:
        _fail(path, "sequence nesting is too deep")
    obj = _object(value, path)
    if "type" in obj and "kind" in obj and obj["type"] != obj["kind"]:
        _fail(path, "'type' and 'kind' must match")
    marker = obj.get("type", obj.get("kind", _UNSET))
    if marker in ("serial", "parallel"):
        _check_keys(obj, {"type", "kind", "steps"}, path)
        group_type = marker
        steps_raw = obj.get("steps")
        if not isinstance(steps_raw, list) or not steps_raw:
            _fail([*path, "steps"], "must be a non-empty list")
        if len(steps_raw) > 200:
            _fail([*path, "steps"], "too many steps")
        steps = [
            _normalize_sequence_node(step, [*path, "steps", str(index)], depth + 1)
            for index, step in enumerate(steps_raw)
        ]
        return {"kind": group_type, "steps": steps}

    if marker is not _UNSET and marker != "zone":
        _fail([*path, "type"], "must be 'serial', 'parallel' or 'zone'")
    _check_keys(obj, {"zone", "zone_id", "duration_s", "kind"}, path)
    if "zone" in obj and "zone_id" in obj:
        _fail(path, "use either 'zone' or 'zone_id', not both")
    zone_id = _id(obj, "zone_id", path, required=False)
    if zone_id is None:
        zone_id = _id(obj, "zone", path, required=False)
    if zone_id is None:
        _fail([*path, "zone"], "is required")
    return {
        "kind": "zone",
        "zone_id": zone_id,
        "duration_s": _number(
            obj, "duration_s", path, required=True, minimum=0, maximum=604800
        ),
    }


def _normalize_sequence(value: Any, path: list[str]) -> dict[str, Any]:
    obj = _object(value, path)
    _check_keys(obj, {"id", "name", "root"}, path)
    sequence_id = _id(obj, "id", path)
    if "root" not in obj:
        _fail([*path, "root"], "is required")
    return {
        "id": sequence_id,
        "name": _string(obj, "name", path, default=sequence_id),
        "root": _normalize_sequence_node(obj["root"], [*path, "root"]),
    }


def _normalize_when(value: Any, path: list[str]) -> dict[str, Any]:
    obj = _object(value, path)
    when_type = obj.get("type", "time")
    if when_type == "time":
        _check_keys(obj, {"type", "time"}, path)
        raw_time = obj.get("time")
        if not isinstance(raw_time, str) or not (match := _TIME_RE.match(raw_time)):
            _fail([*path, "time"], "must use HH:MM (24h)")
        return {"type": "time", "time": f"{match.group(1)}:{match.group(2)}"}
    if when_type == "sun":
        _check_keys(obj, {"type", "event", "offset_s"}, path)
        event = obj.get("event")
        if event not in ("sunrise", "sunset"):
            _fail([*path, "event"], "must be 'sunrise' or 'sunset'")
        return {
            "type": "sun",
            "event": event,
            "offset_s": _number(
                obj, "offset_s", path, default=0, minimum=-86400, maximum=86400
            ),
        }
    _fail([*path, "type"], "must be 'time' or 'sun'")
    raise AssertionError("unreachable")


def _normalize_months(value: Any, path: list[str]) -> list[int] | None:
    if value is None:
        return None
    if not isinstance(value, list) or not value:
        _fail(path, "must be a non-empty list of months (1-12)")
    result: list[int] = []
    for index, item in enumerate(value):
        item_path = [*path, str(index)]
        if isinstance(item, str):
            month = _MONTHS.get(item.lower())
            if month is None:
                _fail(
                    item_path,
                    "must be a month number (1-12) or abbreviation (jan..dec)",
                )
        elif isinstance(item, int) and not isinstance(item, bool) and 1 <= item <= 12:
            month = item
        else:
            _fail(item_path, "must be a month number (1-12) or abbreviation (jan..dec)")
        if month not in result:
            result.append(month)
    return sorted(result)


def _normalize_weekdays(value: Any, path: list[str]) -> list[int] | None:
    if value is None:
        return None
    if not isinstance(value, list) or not value:
        _fail(path, "must be a non-empty list of weekdays (0=Monday .. 6=Sunday)")
    result: list[int] = []
    for index, item in enumerate(value):
        item_path = [*path, str(index)]
        if isinstance(item, str):
            day = _WEEKDAYS.get(item.lower()[:3])
            if day is None:
                _fail(
                    item_path,
                    "must be a weekday number (0-6) or abbreviation (mon..sun)",
                )
        elif isinstance(item, int) and not isinstance(item, bool) and 0 <= item <= 6:
            day = item
        else:
            _fail(
                item_path, "must be a weekday number (0-6) or abbreviation (mon..sun)"
            )
        if day not in result:
            result.append(day)
    return sorted(result)


def _normalize_schedule(value: Any, path: list[str]) -> dict[str, Any]:
    obj = _object(value, path)
    _check_keys(
        obj,
        {
            "id",
            "name",
            "enabled",
            "sequence_id",
            "when",
            "months",
            "weekdays",
            "anchor",
            "runtime",
        },
        path,
    )
    schedule_id = _id(obj, "id", path)
    sequence_id = _id(obj, "sequence_id", path)
    anchor = obj.get("anchor", "start")
    if anchor not in ("start", "finish"):
        _fail([*path, "anchor"], "must be 'start' or 'finish'")

    runtime_obj = _object(obj.get("runtime", {"type": "fixed"}), [*path, "runtime"])
    runtime_type = runtime_obj.get("type", "fixed")
    if runtime_type == "fixed":
        _check_keys(runtime_obj, {"type"}, [*path, "runtime"])
        runtime: dict[str, Any] = {"type": "fixed"}
    elif runtime_type == "et":
        _check_keys(runtime_obj, {"type"}, [*path, "runtime"])
        runtime = {"type": "et"}
    elif runtime_type == "scale":
        _check_keys(runtime_obj, {"type", "factor"}, [*path, "runtime"])
        runtime = {
            "type": "scale",
            "factor": _number(
                runtime_obj,
                "factor",
                [*path, "runtime"],
                default=1,
                exclusive_minimum=0,
                maximum=100,
            ),
        }
    elif runtime_type == "duration":
        _check_keys(runtime_obj, {"type", "duration_s"}, [*path, "runtime"])
        runtime = {
            "type": "duration",
            "duration_s": _number(
                runtime_obj,
                "duration_s",
                [*path, "runtime"],
                required=True,
                exclusive_minimum=0,
                maximum=604800,
            ),
        }
    else:
        _fail(
            [*path, "runtime", "type"],
            "must be 'fixed', 'scale', 'duration' or 'et'",
        )

    return {
        "id": schedule_id,
        "name": _string(obj, "name", path, default=schedule_id),
        "enabled": _bool(obj, "enabled", path, default=True),
        "sequence_id": sequence_id,
        "when": _normalize_when(
            obj.get("when", {"type": "time", "time": "06:00"}), [*path, "when"]
        ),
        "months": _normalize_months(obj.get("months"), [*path, "months"]),
        "weekdays": _normalize_weekdays(obj.get("weekdays"), [*path, "weekdays"]),
        "anchor": anchor,
        "runtime": runtime,
    }


def _normalize_hydraulics(value: Any, path: list[str]) -> dict[str, Any]:
    if value is None:
        return {"nodes": [], "edges": []}
    obj = _object(value, path)
    _check_keys(obj, {"nodes", "edges"}, path)
    nodes: list[dict[str, Any]] = []
    for index, node_raw in enumerate(_list(obj.get("nodes"), [*path, "nodes"])):
        node_path = [*path, "nodes", str(index)]
        node = _object(node_raw, node_path)
        _check_keys(
            node,
            {
                "id",
                "name",
                "kind",
                "entity_id",
                "max_flow_lpm",
                "pressure_bar",
                "max_pressure_bar",
                "volume_l",
            },
            node_path,
        )
        node_id = _id(node, "id", node_path)
        kind = node.get("kind")
        if kind not in ("source", "rainwater", "reservoir", "pump", "manifold"):
            _fail(
                [*node_path, "kind"],
                "must be 'source', 'rainwater', 'reservoir', 'pump' or 'manifold'",
            )
        entity_id = _string(node, "entity_id", node_path)
        if entity_id is not None and not _ENTITY_ID_RE.match(entity_id):
            _fail([*node_path, "entity_id"], "must look like domain.entity_id")
        nodes.append(
            {
                "id": node_id,
                "name": _string(node, "name", node_path, default=node_id),
                "kind": kind,
                "entity_id": entity_id,
                "max_flow_lpm": _number(
                    node, "max_flow_lpm", node_path, minimum=0, maximum=1000000
                ),
                "pressure_bar": _number(
                    node, "pressure_bar", node_path, minimum=0, maximum=1000
                ),
                "max_pressure_bar": _number(
                    node, "max_pressure_bar", node_path, minimum=0, maximum=1000
                ),
                "volume_l": _number(
                    node, "volume_l", node_path, minimum=0, maximum=10000000
                ),
            }
        )

    edges: list[dict[str, Any]] = []
    for index, edge_raw in enumerate(_list(obj.get("edges"), [*path, "edges"])):
        edge_path = [*path, "edges", str(index)]
        edge = _object(edge_raw, edge_path)
        _check_keys(
            edge, {"from", "to", "max_flow_lpm", "length_m", "diameter_mm"}, edge_path
        )
        edges.append(
            {
                "from": _id(edge, "from", edge_path),
                "to": _id(edge, "to", edge_path),
                "max_flow_lpm": _number(
                    edge, "max_flow_lpm", edge_path, minimum=0, maximum=1000000
                ),
                "length_m": _number(
                    edge, "length_m", edge_path, minimum=0, maximum=10000
                ),
                "diameter_mm": _number(
                    edge, "diameter_mm", edge_path, minimum=0, maximum=10000
                ),
            }
        )
    return {"nodes": nodes, "edges": edges}


def _optional_entity_id(obj: dict[str, Any], key: str, path: list[str]) -> str | None:
    value = _string(obj, key, path)
    if value is not None and not _ENTITY_ID_RE.match(value):
        _fail([*path, key], "must look like domain.entity_id")
    return value


def _normalize_weather(value: Any, path: list[str]) -> dict[str, Any]:
    if value is None:
        value = {}
    obj = _object(value, path)
    _check_keys(
        obj,
        {
            "enabled",
            "weather_entity",
            "reference_et_entity",
            "min_temperature_entity",
            "max_temperature_entity",
            "rainfall_entity",
            "rainfall_effectiveness",
        },
        path,
    )
    return {
        "enabled": _bool(obj, "enabled", path, default=True),
        "weather_entity": _optional_entity_id(obj, "weather_entity", path),
        "reference_et_entity": _optional_entity_id(obj, "reference_et_entity", path),
        "min_temperature_entity": _optional_entity_id(
            obj, "min_temperature_entity", path
        ),
        "max_temperature_entity": _optional_entity_id(
            obj, "max_temperature_entity", path
        ),
        "rainfall_entity": _optional_entity_id(obj, "rainfall_entity", path),
        "rainfall_effectiveness": _number(
            obj,
            "rainfall_effectiveness",
            path,
            default=0.8,
            minimum=0,
            maximum=1,
        ),
    }


def validate_config(data: Any) -> dict[str, Any]:  # noqa: C901
    """Validate and normalise a configuration document.

    Raises probatio.Invalid with a path to the offending field.
    """
    obj = _object(data, [])
    _check_keys(
        obj,
        {
            "version",
            "zones",
            "areas",
            "controllers",
            "sequences",
            "schedules",
            "hydraulics",
            "weather",
        },
        [],
    )
    version = obj.get("version", CONFIG_VERSION)
    if version != CONFIG_VERSION:
        _fail(["version"], f"must be {CONFIG_VERSION}")

    zones = [
        _normalize_zone(z, ["zones", str(i)])
        for i, z in enumerate(_list(obj.get("zones"), ["zones"]))
    ]
    areas = [
        _normalize_area(a, ["areas", str(i)])
        for i, a in enumerate(_list(obj.get("areas"), ["areas"]))
    ]
    controllers = [
        _normalize_controller(c, ["controllers", str(i)])
        for i, c in enumerate(_list(obj.get("controllers"), ["controllers"]))
    ]
    sequences = [
        _normalize_sequence(s, ["sequences", str(i)])
        for i, s in enumerate(_list(obj.get("sequences"), ["sequences"]))
    ]
    schedules = [
        _normalize_schedule(s, ["schedules", str(i)])
        for i, s in enumerate(_list(obj.get("schedules"), ["schedules"]))
    ]
    hydraulics = _normalize_hydraulics(obj.get("hydraulics"), ["hydraulics"])
    weather = _normalize_weather(obj.get("weather"), ["weather"])

    def _unique(items: list[dict[str, Any]], prefix: str) -> dict[str, dict[str, Any]]:
        seen: dict[str, dict[str, Any]] = {}
        for index, item in enumerate(items):
            if item["id"] in seen:
                _fail([prefix, str(index), "id"], f"duplicate id '{item['id']}'")
            seen[item["id"]] = item
        return seen

    zones_by_id = _unique(zones, "zones")
    areas_by_id = _unique(areas, "areas")
    controllers_by_id = _unique(controllers, "controllers")
    sequences_by_id = _unique(sequences, "sequences")
    _unique(schedules, "schedules")

    node_ids: dict[str, dict[str, Any]] = {}
    for index, node in enumerate(hydraulics["nodes"]):
        if node["id"] in node_ids:
            _fail(
                ["hydraulics", "nodes", str(index), "id"],
                f"duplicate id '{node['id']}'",
            )
        node_ids[node["id"]] = node

    outgoing: dict[str, list[str]] = {node_id: [] for node_id in node_ids}
    for index, edge in enumerate(hydraulics["edges"]):
        for end in ("from", "to"):
            if edge[end] not in node_ids:
                _fail(
                    ["hydraulics", "edges", str(index), end],
                    f"unknown node '{edge[end]}'",
                )
        if edge["from"] == edge["to"]:
            _fail(
                ["hydraulics", "edges", str(index)],
                "an edge cannot connect a node to itself",
            )
        outgoing[edge["from"]].append(edge["to"])

    checked: set[str] = set()

    def _check_cycle(node_id: str, trail: set[str]) -> None:
        if node_id in trail:
            _fail(["hydraulics", "edges"], "hydraulic network contains a cycle")
        if node_id in checked:
            return
        trail.add(node_id)
        for target in outgoing[node_id]:
            _check_cycle(target, trail)
        trail.remove(node_id)
        checked.add(node_id)

    for node_id in node_ids:
        _check_cycle(node_id, set())

    def _check_node_ref(value: str | None, path: list[str]) -> None:
        if value is not None and value not in node_ids:
            _fail(path, f"unknown hydraulic node '{value}'")

    for index, zone in enumerate(zones):
        path = ["zones", str(index)]
        if (
            zone["controller_id"] is not None
            and zone["controller_id"] not in controllers_by_id
        ):
            _fail(
                [*path, "controller_id"],
                f"unknown controller '{zone['controller_id']}'",
            )
        _check_node_ref(zone["supply_node"], [*path, "supply_node"])
        for e_index, emitter in enumerate(zone["emitters"]):
            if emitter["area_id"] is not None and emitter["area_id"] not in areas_by_id:
                _fail(
                    [*path, "emitters", str(e_index), "area_id"],
                    f"unknown area '{emitter['area_id']}'",
                )

    for index, controller in enumerate(controllers):
        _check_node_ref(
            controller["supply_node"], ["controllers", str(index), "supply_node"]
        )

    def _check_sequence_refs(node: dict[str, Any], path: list[str]) -> None:
        if node["kind"] == "zone":
            if node["zone_id"] not in zones_by_id:
                _fail([*path, "zone"], f"unknown zone '{node['zone_id']}'")
            return
        for index, step in enumerate(node["steps"]):
            _check_sequence_refs(step, [*path, "steps", str(index)])

    for index, sequence in enumerate(sequences):
        _check_sequence_refs(sequence["root"], ["sequences", str(index), "root"])

    for index, schedule in enumerate(schedules):
        path = ["schedules", str(index)]
        if schedule["sequence_id"] not in sequences_by_id:
            _fail(
                [*path, "sequence_id"], f"unknown sequence '{schedule['sequence_id']}'"
            )

    return {
        "version": CONFIG_VERSION,
        "zones": zones,
        "areas": areas,
        "controllers": controllers,
        "sequences": sequences,
        "schedules": schedules,
        "hydraulics": hydraulics,
        "weather": weather,
    }


def config_warnings(config: dict[str, Any]) -> list[str]:
    """Return non-fatal consistency warnings for a validated config."""
    warnings: list[str] = []
    for zone in config["zones"]:
        if zone["emitters"]:
            total = sum(e["flow_lpm"] for e in zone["emitters"])
            if total <= 0:
                warnings.append(
                    f"Zone '{zone['name']}' has emitters but zero total flow"
                )
        elif zone["flow_lpm"] is None:
            warnings.append(
                f"Zone '{zone['name']}' has no emitters or flow rate; flow checks are skipped"
            )
    if config["zones"] and not config["sequences"]:
        warnings.append("No sequences defined yet")
    return warnings
