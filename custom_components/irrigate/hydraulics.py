"""Hydraulic helpers shared by the planner."""

import math
from typing import Any


def area_size(shape: dict[str, Any]) -> float:
    """Return the area of a validated area shape in square metres."""
    shape_type = shape["type"]
    if shape_type == "rect":
        return float(shape["width"]) * float(shape["height"])
    if shape_type == "circle":
        sweep = float(shape.get("sweep_deg", 360))
        return math.pi * float(shape["radius"]) ** 2 * sweep / 360.0
    if shape_type == "polygon":
        points = shape["points"]
        total = 0.0
        for index, (x1, y1) in enumerate(points):
            x2, y2 = points[(index + 1) % len(points)]
            total += x1 * y2 - x2 * y1
        return abs(total) / 2.0
    raise ValueError(f"unknown shape type: {shape_type}")


def area_net_size(area: dict[str, Any]) -> float:
    """Return the outer area size minus its cutout subshapes."""
    cutout_area = sum(area_size(cutout) for cutout in area.get("cutouts", []))
    return max(0.0, area_size(area["shape"]) - cutout_area)


def zone_flow_lpm(zone: dict[str, Any]) -> float | None:
    """Return the design flow of a zone in L/min, or None if unknown."""
    if zone["emitters"]:
        return float(sum(emitter["flow_lpm"] for emitter in zone["emitters"]))
    if zone["flow_lpm"] is not None:
        return float(zone["flow_lpm"])
    return None


def compute_zone_metrics(config: dict[str, Any]) -> dict[str, dict[str, Any]]:
    """Return derived flow, area and precipitation metrics per zone."""
    areas_by_id = {area["id"]: area for area in config["areas"]}
    metrics: dict[str, dict[str, Any]] = {}
    for zone in config["zones"]:
        flow = zone_flow_lpm(zone)
        area_ids = sorted(
            {
                emitter["area_id"]
                for emitter in zone["emitters"]
                if emitter.get("area_id") is not None
            }
        )
        area_m2 = sum(area_net_size(areas_by_id[area_id]) for area_id in area_ids)
        precip = None
        if flow is not None and area_m2 > 0:
            precip = 60.0 * flow / area_m2
        metrics[zone["id"]] = {
            "flow_lpm": flow,
            "area_ids": area_ids,
            "area_m2": area_m2 if area_ids else None,
            "precip_mm_h": precip,
        }
    return metrics
