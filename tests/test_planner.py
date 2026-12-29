"""Tests for the Irrigate planner and hydraulic analysis."""

from custom_components.irrigate.hydraulics import compute_zone_metrics
from custom_components.irrigate.planner import build_plan, format_duration
from custom_components.irrigate.schema import validate_config
import pytest


def make_config(
    *,
    zones: list[dict] | None = None,
    hydraulics: dict | None = None,
    sequences: list[dict] | None = None,
    controllers: list[dict] | None = None,
    areas: list[dict] | None = None,
) -> dict:
    """Build and validate a configuration from test keyword arguments."""
    raw: dict = {}
    if zones is not None:
        raw["zones"] = zones
    if hydraulics is not None:
        raw["hydraulics"] = hydraulics
    if sequences is not None:
        raw["sequences"] = sequences
    if controllers is not None:
        raw["controllers"] = controllers
    if areas is not None:
        raw["areas"] = areas
    return validate_config(raw)


def zone(zone_id: str, flow: float | None = None, **extra) -> dict:
    """Build a raw zone dictionary suitable for schema validation."""
    data: dict = {
        "id": zone_id,
        "name": zone_id.title(),
        "entity_id": f"switch.valve_{zone_id}",
    }
    if flow is not None:
        data["flow_lpm"] = flow
    data.update(extra)
    return data


def test_nested_serial_parallel_timing() -> None:
    """Nested serial parallel timing."""
    config = make_config(
        zones=[zone("z1", 10), zone("z2", 15)],
        sequences=[
            {
                "id": "seq",
                "name": "Mixed",
                "root": {
                    "type": "serial",
                    "steps": [
                        {"zone": "z1", "duration_s": 600},
                        {
                            "type": "parallel",
                            "steps": [
                                {"zone": "z1", "duration_s": 300},
                                {"zone": "z2", "duration_s": 300},
                            ],
                        },
                    ],
                },
            }
        ],
    )
    plan = build_plan(config, "seq")
    assert plan["total_duration_s"] == 900
    assert plan["scale"] == 1.0
    assert [
        (leaf["zone_id"], leaf["start_s"], leaf["end_s"]) for leaf in plan["leaves"]
    ] == [
        ("z1", 0.0, 600.0),
        ("z1", 600.0, 900.0),
        ("z2", 600.0, 900.0),
    ]
    assert plan["zone_totals"] == {"z1": 900.0, "z2": 300.0}
    assert plan["analysis"]["errors"] == []


def test_parallel_makespan_and_scale() -> None:
    """Parallel makespan and scale."""
    config = make_config(
        zones=[zone("z1", 10), zone("z2", 10)],
        sequences=[
            {
                "id": "seq",
                "root": {
                    "type": "parallel",
                    "steps": [
                        {"zone": "z1", "duration_s": 300},
                        {"zone": "z2", "duration_s": 600},
                    ],
                },
            }
        ],
    )
    plan = build_plan(config, "seq")
    assert plan["total_duration_s"] == 600
    scaled = build_plan(config, "seq", scale=2)
    assert scaled["total_duration_s"] == 1200
    assert scaled["zone_totals"] == {"z1": 600.0, "z2": 1200.0}
    fitted = build_plan(config, "seq", duration_s=900)
    assert fitted["scale"] == 1.5
    assert fitted["total_duration_s"] == 900


def test_unknown_sequence_and_bad_arguments() -> None:
    """Unknown sequence and bad arguments."""
    config = make_config(
        zones=[zone("z1", 10)],
        sequences=[
            {
                "id": "seq",
                "root": {"type": "serial", "steps": [{"zone": "z1", "duration_s": 60}]},
            }
        ],
    )
    with pytest.raises(ValueError):
        build_plan(config, "missing")
    with pytest.raises(ValueError):
        build_plan(config, "seq", scale=0)
    with pytest.raises(ValueError):
        build_plan(config, "seq", duration_s=-1)


def test_same_zone_overlap_is_an_error() -> None:
    """Same zone overlap is an error."""
    config = make_config(
        zones=[zone("z1", 10)],
        sequences=[
            {
                "id": "seq",
                "root": {
                    "type": "parallel",
                    "steps": [
                        {"zone": "z1", "duration_s": 300},
                        {"zone": "z1", "duration_s": 300},
                    ],
                },
            }
        ],
    )
    plan = build_plan(config, "seq")
    assert len(plan["analysis"]["errors"]) == 1
    assert "Zone 'Z1'" in plan["analysis"]["errors"][0]
    assert "overlapping" in plan["analysis"]["errors"][0]


def test_back_to_back_same_zone_is_allowed() -> None:
    """Back to back same zone is allowed."""
    config = make_config(
        zones=[zone("z1", 10)],
        sequences=[
            {
                "id": "seq",
                "root": {
                    "type": "serial",
                    "steps": [
                        {"zone": "z1", "duration_s": 300},
                        {"zone": "z1", "duration_s": 300},
                    ],
                },
            }
        ],
    )
    plan = build_plan(config, "seq")
    assert plan["analysis"]["errors"] == []
    assert plan["analysis"]["warnings"] == []


def test_zone_max_runtime_warning() -> None:
    """Zone max runtime warning."""
    config = make_config(
        zones=[zone("z1", 10, max_runtime_s=300)],
        sequences=[
            {
                "id": "seq",
                "root": {
                    "type": "serial",
                    "steps": [{"zone": "z1", "duration_s": 600}],
                },
            }
        ],
    )
    plan = build_plan(config, "seq")
    assert any("above its maximum" in item for item in plan["analysis"]["warnings"])
    assert plan["analysis"]["errors"] == []


def test_controller_parallel_limit() -> None:
    """Controller parallel limit."""
    config = make_config(
        zones=[
            zone("z1", 10, controller_id="c1"),
            zone("z2", 10, controller_id="c1"),
        ],
        controllers=[{"id": "c1", "name": "Main", "max_parallel_zones": 1}],
        sequences=[
            {
                "id": "seq",
                "root": {
                    "type": "parallel",
                    "steps": [
                        {"zone": "z1", "duration_s": 300},
                        {"zone": "z2", "duration_s": 300},
                    ],
                },
            }
        ],
    )
    plan = build_plan(config, "seq")
    assert any(
        "Controller 'Main' runs 2 zones concurrently" in item
        for item in plan["analysis"]["warnings"]
    )

    config_ok = make_config(
        zones=[
            zone("z1", 10, controller_id="c1"),
            zone("z2", 10, controller_id="c1"),
        ],
        controllers=[{"id": "c1", "name": "Main", "max_parallel_zones": 2}],
        sequences=config["sequences"],
    )
    plan_ok = build_plan(config_ok, "seq")
    assert not any(
        "runs 2 zones concurrently" in item for item in plan_ok["analysis"]["warnings"]
    )


def test_controller_limit_not_tripped_by_sequential_zones() -> None:
    """Controller limit not tripped by sequential zones."""
    config = make_config(
        zones=[
            zone("z1", 10, controller_id="c1"),
            zone("z2", 10, controller_id="c1"),
        ],
        controllers=[{"id": "c1", "name": "Main", "max_parallel_zones": 1}],
        sequences=[
            {
                "id": "seq",
                "root": {
                    "type": "serial",
                    "steps": [
                        {"zone": "z1", "duration_s": 300},
                        {"zone": "z2", "duration_s": 300},
                    ],
                },
            }
        ],
    )
    plan = build_plan(config, "seq")
    assert not any(
        "runs 2 zones concurrently" in item for item in plan["analysis"]["warnings"]
    )


def test_hydraulic_flow_budget_warnings() -> None:
    """Hydraulic flow budget warnings."""
    config = make_config(
        zones=[
            zone("z1", 10, controller_id="c1"),
            zone("z2", 15, controller_id="c1"),
        ],
        controllers=[{"id": "c1", "supply_node": "m1"}],
        hydraulics={
            "nodes": [
                {"id": "src", "name": "Mains", "kind": "source", "max_flow_lpm": 20},
                {"id": "pump", "name": "Pump", "kind": "pump", "max_flow_lpm": 40},
                {
                    "id": "m1",
                    "name": "Manifold",
                    "kind": "manifold",
                    "max_flow_lpm": 18,
                },
            ],
            "edges": [
                {"from": "src", "to": "pump", "max_flow_lpm": 20},
                {"from": "pump", "to": "m1", "max_flow_lpm": 30},
            ],
        },
        sequences=[
            {
                "id": "seq",
                "root": {
                    "type": "parallel",
                    "steps": [
                        {"zone": "z1", "duration_s": 300},
                        {"zone": "z2", "duration_s": 300},
                    ],
                },
            }
        ],
    )
    plan = build_plan(config, "seq")
    warnings = plan["analysis"]["warnings"]
    assert any(
        "Hydraulic manifold 'Manifold' needs 25.0 L/min" in item for item in warnings
    )
    assert any("Hydraulic source 'Mains' needs 25.0 L/min" in item for item in warnings)
    assert any(
        "Connection 'Mains' -> 'Pump' needs 25.0 L/min" in item for item in warnings
    )
    assert not any("Pump" in item and "Hydraulic pump" in item for item in warnings)
    assert plan["analysis"]["errors"] == []


def test_hydraulic_flow_ok_and_sequential_budget() -> None:
    """Hydraulic flow ok and sequential budget."""
    config = make_config(
        zones=[zone("z1", 10, supply_node="m1"), zone("z2", 15, supply_node="m1")],
        hydraulics={
            "nodes": [
                {"id": "src", "name": "Mains", "kind": "source", "max_flow_lpm": 20},
                {
                    "id": "m1",
                    "name": "Manifold",
                    "kind": "manifold",
                    "max_flow_lpm": 18,
                },
            ],
            "edges": [{"from": "src", "to": "m1", "max_flow_lpm": 16}],
        },
        sequences=[
            {
                "id": "seq",
                "root": {
                    "type": "serial",
                    "steps": [
                        {"zone": "z1", "duration_s": 300},
                        {"zone": "z2", "duration_s": 300},
                    ],
                },
            }
        ],
    )
    plan = build_plan(config, "seq")
    assert plan["analysis"]["warnings"] == []

    # Running both at the same time overloads the manifold and the connection.
    parallel = make_config(
        zones=[zone("z1", 10, supply_node="m1"), zone("z2", 15, supply_node="m1")],
        hydraulics=config["hydraulics"],
        sequences=[
            {
                "id": "seq",
                "root": {
                    "type": "parallel",
                    "steps": [
                        {"zone": "z1", "duration_s": 300},
                        {"zone": "z2", "duration_s": 300},
                    ],
                },
            }
        ],
    )
    plan_parallel = build_plan(parallel, "seq")
    warnings = plan_parallel["analysis"]["warnings"]
    assert any(
        "Connection 'Mains' -> 'Manifold' needs 25.0 L/min" in item for item in warnings
    )


def test_merged_hydraulic_feeds_checked_upstream() -> None:
    """Merged feeds put demand on every upstream branch."""
    config = make_config(
        zones=[zone("z1", 12, supply_node="tank")],
        hydraulics={
            "nodes": [
                {"id": "mains", "name": "Water main", "kind": "source"},
                {"id": "rain", "name": "Rainwater", "kind": "rainwater"},
                {"id": "tank", "name": "Reservoir", "kind": "reservoir"},
            ],
            "edges": [
                {"from": "mains", "to": "tank", "max_flow_lpm": 10},
                {"from": "rain", "to": "tank", "max_flow_lpm": 20},
            ],
        },
        sequences=[
            {
                "id": "seq",
                "root": {"type": "serial", "steps": [{"zone": "z1", "duration_s": 60}]},
            }
        ],
    )
    plan = build_plan(config, "seq")
    warnings = plan["analysis"]["warnings"]
    assert any(
        "Connection 'Water main' -> 'Reservoir' needs 12.0 L/min" in item
        for item in warnings
    )
    assert not any("Rainwater" in item for item in warnings)
    assert plan["analysis"]["errors"] == []


def test_supply_node_override_limits_checked_node() -> None:
    """Supply node override limits checked node."""
    config = make_config(
        zones=[zone("z1", 10, supply_node="m1"), zone("z2", 15, supply_node="src")],
        hydraulics={
            "nodes": [
                {"id": "src", "name": "Mains", "kind": "source", "max_flow_lpm": 20},
                {
                    "id": "m1",
                    "name": "Manifold",
                    "kind": "manifold",
                    "max_flow_lpm": 18,
                },
            ],
            "edges": [{"from": "src", "to": "m1", "max_flow_lpm": 16}],
        },
        sequences=[
            {
                "id": "seq",
                "root": {
                    "type": "parallel",
                    "steps": [
                        {"zone": "z1", "duration_s": 300},
                        {"zone": "z2", "duration_s": 300},
                    ],
                },
            }
        ],
    )
    plan = build_plan(config, "seq")
    warnings = plan["analysis"]["warnings"]
    # 25 L/min total at the source, nothing above m1's 18 L/min limit.
    assert any("Hydraulic source 'Mains' needs 25.0 L/min" in item for item in warnings)
    assert not any("Hydraulic manifold 'Manifold'" in item for item in warnings)


def test_unknown_flow_warning() -> None:
    """Unknown flow warning."""
    config = make_config(
        zones=[zone("z1")],
        hydraulics={
            "nodes": [
                {"id": "src", "name": "Mains", "kind": "source", "max_flow_lpm": 5}
            ],
            "edges": [],
        },
        sequences=[
            {
                "id": "seq",
                "root": {"type": "serial", "steps": [{"zone": "z1", "duration_s": 60}]},
            }
        ],
    )
    plan = build_plan(config, "seq")
    warnings = plan["analysis"]["warnings"]
    assert any("Flow rate is unknown for: Z1" in item for item in warnings)
    assert not any("above its limit" in item for item in warnings)


def test_zone_metrics_and_precipitation() -> None:
    """Zone metrics and precipitation."""
    config = make_config(
        areas=[
            {
                "id": "lawn",
                "shape": {"type": "rect", "x": 0, "y": 0, "width": 10, "height": 5},
            }
        ],
        zones=[
            zone(
                "z1",
                emitters=[
                    {
                        "type": "drip",
                        "flow_lpm": 4,
                        "position": [2, 2],
                        "area_id": "lawn",
                    },
                    {
                        "type": "drip",
                        "flow_lpm": 6,
                        "position": [4, 2],
                        "area_id": "lawn",
                    },
                ],
            )
        ],
        sequences=[
            {
                "id": "seq",
                "root": {"type": "serial", "steps": [{"zone": "z1", "duration_s": 60}]},
            }
        ],
    )
    metrics = compute_zone_metrics(config)
    assert metrics["z1"]["flow_lpm"] == 10
    assert metrics["z1"]["area_ids"] == ["lawn"]
    assert metrics["z1"]["area_m2"] == 50
    assert metrics["z1"]["precip_mm_h"] == pytest.approx(12.0)

    plan = build_plan(config, "seq")
    assert plan["zone_metrics"]["z1"]["precip_mm_h"] == pytest.approx(12.0)


def test_area_sector_and_cutout_metrics() -> None:
    """Sector area and cutouts are reflected in zone precipitation metrics."""
    config = make_config(
        areas=[
            {
                "id": "lawn",
                "shape": {
                    "type": "circle",
                    "x": 0,
                    "y": 0,
                    "radius": 10,
                    "sweep_deg": 180,
                    "azimuth_deg": 90,
                },
                "cutouts": [{"type": "rect", "x": 0, "y": 0, "width": 2, "height": 5}],
            }
        ],
        zones=[
            zone(
                "z1",
                emitters=[
                    {
                        "type": "drip",
                        "flow_lpm": 10,
                        "position": [2, 2],
                        "area_id": "lawn",
                    }
                ],
            )
        ],
    )
    metrics = compute_zone_metrics(config)
    expected_area = 50 * 3.141592653589793 - 10
    assert metrics["z1"]["area_m2"] == pytest.approx(expected_area)
    assert metrics["z1"]["precip_mm_h"] == pytest.approx(600 / expected_area)


def test_format_duration() -> None:
    """Format duration."""
    assert format_duration(0) == "0:00"
    assert format_duration(59) == "0:59"
    assert format_duration(60) == "1:00"
    assert format_duration(3600) == "1:00:00"
    assert format_duration(3661) == "1:01:01"
