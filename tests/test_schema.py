"""Tests for the Irrigate configuration schema."""

import copy

from custom_components.irrigate.schema import (
    CONFIG_VERSION,
    config_warnings,
    empty_config,
    validate_config,
)
import probatio
import pytest


def test_empty_config_validates_and_is_idempotent() -> None:
    """Empty config validates and is idempotent."""
    config = validate_config(empty_config())
    assert config["version"] == CONFIG_VERSION
    assert config["zones"] == []
    assert config["hydraulics"] == {"nodes": [], "edges": []}
    assert validate_config(config) == config


def test_minimal_zone_defaults() -> None:
    """Minimal zone defaults."""
    config = validate_config(
        {
            "zones": [
                {"id": "lawn", "entity_id": "switch.valve_lawn"},
            ]
        }
    )
    zone = config["zones"][0]
    assert zone["id"] == "lawn"
    assert zone["name"] == "lawn"
    assert zone["allow_manual"] is True
    assert zone["emitters"] == []
    assert zone["flow_lpm"] is None
    assert zone["max_runtime_s"] is None


def test_unknown_key_and_bad_identifier_rejected() -> None:
    """Unknown key and bad identifier rejected."""
    with pytest.raises(probatio.Invalid) as exc_info:
        validate_config({"zones": [{"id": "Bad ID", "entity_id": "switch.valve"}]})
    assert "zones" in exc_info.value.path

    with pytest.raises(probatio.Invalid):
        validate_config(
            {"zones": [{"id": "z1", "entity_id": "switch.valve", "bogus": 1}]}
        )


def test_invalid_entity_id_rejected() -> None:
    """Invalid entity id rejected."""
    with pytest.raises(probatio.Invalid):
        validate_config({"zones": [{"id": "z1", "entity_id": "Not An Entity"}]})


def test_duplicate_ids_rejected() -> None:
    """Duplicate ids rejected."""
    with pytest.raises(probatio.Invalid) as exc_info:
        validate_config(
            {
                "zones": [
                    {"id": "z1", "entity_id": "switch.a"},
                    {"id": "z1", "entity_id": "switch.b"},
                ]
            }
        )
    assert exc_info.value.path == ["zones", "1", "id"]


def test_unknown_references_rejected() -> None:
    """Unknown references rejected."""
    with pytest.raises(probatio.Invalid) as exc_info:
        validate_config(
            {
                "zones": [
                    {
                        "id": "z1",
                        "entity_id": "switch.a",
                        "controller_id": "missing",
                    }
                ]
            }
        )
    assert exc_info.value.path == ["zones", "0", "controller_id"]

    with pytest.raises(probatio.Invalid):
        validate_config(
            {
                "zones": [
                    {
                        "id": "z1",
                        "entity_id": "switch.a",
                        "emitters": [
                            {"type": "drip", "flow_lpm": 2, "area_id": "nope"}
                        ],
                    }
                ]
            }
        )

    with pytest.raises(probatio.Invalid):
        validate_config(
            {
                "zones": [{"id": "z1", "entity_id": "switch.a"}],
                "sequences": [
                    {
                        "id": "s1",
                        "root": {
                            "kind": "serial",
                            "steps": [{"zone": "missing", "duration_s": 60}],
                        },
                    }
                ],
            }
        )

    with pytest.raises(probatio.Invalid):
        validate_config(
            {
                "zones": [{"id": "z1", "entity_id": "switch.a"}],
                "sequences": [
                    {
                        "id": "s1",
                        "root": {
                            "kind": "serial",
                            "steps": [{"zone": "z1", "duration_s": 60}],
                        },
                    }
                ],
                "schedules": [{"id": "sched", "sequence_id": "missing"}],
            }
        )


def test_hydraulic_validation_errors() -> None:
    """Hydraulic validation errors."""
    with pytest.raises(probatio.Invalid):
        validate_config(
            {
                "hydraulics": {
                    "nodes": [{"id": "a", "kind": "source"}],
                    "edges": [{"from": "a", "to": "missing"}],
                }
            }
        )

    with pytest.raises(probatio.Invalid):
        validate_config(
            {
                "hydraulics": {
                    "nodes": [
                        {"id": "a", "kind": "source"},
                        {"id": "b", "kind": "manifold"},
                    ],
                    "edges": [{"from": "a", "to": "a"}],
                }
            }
        )

    with pytest.raises(probatio.Invalid) as exc_info:
        validate_config(
            {
                "hydraulics": {
                    "nodes": [
                        {"id": "a", "kind": "source"},
                        {"id": "b", "kind": "manifold"},
                        {"id": "c", "kind": "manifold"},
                    ],
                    "edges": [{"from": "a", "to": "c"}, {"from": "b", "to": "c"}],
                }
            }
        )
    assert "incoming edge" in exc_info.value.msg

    with pytest.raises(probatio.Invalid) as exc_info:
        validate_config(
            {
                "hydraulics": {
                    "nodes": [
                        {"id": "a", "kind": "source"},
                        {"id": "b", "kind": "manifold"},
                        {"id": "c", "kind": "manifold"},
                    ],
                    "edges": [
                        {"from": "a", "to": "b"},
                        {"from": "b", "to": "c"},
                        {"from": "c", "to": "a"},
                    ],
                }
            }
        )
    assert "cycle" in exc_info.value.msg


def test_area_color_optional_and_validated() -> None:
    """Area colours are optional hex values and normalised to lowercase."""
    config = validate_config(
        {
            "areas": [
                {
                    "id": "lawn",
                    "color": "#1565C0",
                    "shape": {"type": "rect", "width": 5, "height": 5},
                }
            ]
        }
    )
    assert config["areas"][0]["color"] == "#1565c0"
    assert validate_config(config) == config

    for bad_color in ("blue", "#12345", "#gggggg", 123):
        with pytest.raises(probatio.Invalid) as exc_info:
            validate_config(
                {
                    "areas": [
                        {
                            "id": "lawn",
                            "color": bad_color,
                            "shape": {"type": "rect", "width": 5, "height": 5},
                        }
                    ]
                }
            )
        assert exc_info.value.path == ["areas", "0", "color"]


def test_emitters_and_flow_consistency() -> None:
    """Emitters and flow consistency."""
    config = validate_config(
        {
            "areas": [
                {
                    "id": "lawn",
                    "shape": {"type": "rect", "x": 0, "y": 0, "width": 10, "height": 5},
                }
            ],
            "zones": [
                {
                    "id": "z1",
                    "entity_id": "switch.v1",
                    "emitters": [
                        {
                            "type": "sector",
                            "flow_lpm": 4,
                            "position": [1, 2],
                            "radius": 3,
                            "sweep_deg": 90,
                            "azimuth_deg": 45,
                            "area_id": "lawn",
                        },
                        {
                            "type": "rect",
                            "flow_lpm": 6,
                            "position": [5, 5],
                            "width": 2,
                            "length": 4,
                            "rotation_deg": 90,
                            "area_id": "lawn",
                        },
                        {"type": "drip", "flow_lpm": 2, "area_id": "lawn"},
                    ],
                }
            ],
        }
    )
    zone = config["zones"][0]
    assert zone["emitters"][0]["sweep_deg"] == 90
    assert zone["emitters"][0]["azimuth_deg"] == 45
    assert zone["emitters"][1]["rotation_deg"] == 90
    assert "position" not in zone["emitters"][2]
    assert validate_config(config) == config

    with pytest.raises(probatio.Invalid) as exc_info:
        validate_config(
            {
                "zones": [
                    {
                        "id": "z1",
                        "entity_id": "switch.v1",
                        "flow_lpm": 99,
                        "emitters": [{"type": "drip", "flow_lpm": 2}],
                    }
                ]
            }
        )
    assert exc_info.value.path == ["zones", "0", "flow_lpm"]


def test_schedule_months_and_weekdays_are_normalized() -> None:
    """Schedule months and weekdays are normalized."""
    config = validate_config(
        {
            "zones": [{"id": "z1", "entity_id": "switch.v1"}],
            "sequences": [
                {
                    "id": "s1",
                    "root": {
                        "kind": "serial",
                        "steps": [{"zone": "z1", "duration_s": 30}],
                    },
                }
            ],
            "schedules": [
                {
                    "id": "sch",
                    "sequence_id": "s1",
                    "when": {"type": "sun", "event": "sunrise", "offset_s": -300},
                    "months": ["Oct", "jan", 1],
                    "weekdays": ["mon", 6, "Monday"],
                    "runtime": {"type": "duration", "duration_s": 600},
                }
            ],
        }
    )
    schedule = config["schedules"][0]
    assert schedule["months"] == [1, 10]
    assert schedule["weekdays"] == [0, 6]
    assert schedule["when"] == {"type": "sun", "event": "sunrise", "offset_s": -300}
    assert schedule["runtime"] == {"type": "duration", "duration_s": 600}
    assert schedule["enabled"] is True
    assert schedule["anchor"] == "start"
    assert validate_config(config) == config


def test_schedule_defaults() -> None:
    """Schedule defaults."""
    config = validate_config(
        {
            "zones": [{"id": "z1", "entity_id": "switch.v1"}],
            "sequences": [
                {
                    "id": "s1",
                    "root": {
                        "kind": "serial",
                        "steps": [{"zone": "z1", "duration_s": 30}],
                    },
                }
            ],
            "schedules": [{"id": "sch", "sequence_id": "s1"}],
        }
    )
    schedule = config["schedules"][0]
    assert schedule["when"] == {"type": "time", "time": "06:00"}
    assert schedule["runtime"] == {"type": "fixed"}
    assert schedule["months"] is None
    assert schedule["weekdays"] is None


def test_sequence_shorthand_and_idempotence() -> None:
    """Sequence shorthand and idempotence."""
    raw = {
        "zones": [
            {"id": "z1", "entity_id": "switch.v1"},
            {"id": "z2", "entity_id": "switch.v2"},
        ],
        "sequences": [
            {
                "id": "root",
                "root": {
                    "type": "parallel",
                    "steps": [
                        {"zone": "z1", "duration_s": 120},
                        {"zone_id": "z2", "duration_s": 180},
                        {"type": "serial", "steps": [{"zone": "z1", "duration_s": 60}]},
                    ],
                },
            }
        ],
    }
    config = validate_config(raw)
    root = config["sequences"][0]["root"]
    assert root["kind"] == "parallel"
    assert root["steps"][0] == {"kind": "zone", "zone_id": "z1", "duration_s": 120.0}
    assert root["steps"][1]["kind"] == "zone"
    assert root["steps"][2]["kind"] == "serial"

    again = validate_config(copy.deepcopy(config))
    assert again == config


def test_sequence_validation_errors() -> None:
    """Sequence validation errors."""
    zones = [{"id": "z1", "entity_id": "switch.v1"}]
    with pytest.raises(probatio.Invalid):
        validate_config(
            {
                "zones": zones,
                "sequences": [{"id": "s", "root": {"type": "serial", "steps": []}}],
            }
        )
    with pytest.raises(probatio.Invalid):
        validate_config(
            {
                "zones": zones,
                "sequences": [
                    {
                        "id": "s",
                        "root": {
                            "type": "serial",
                            "steps": [{"zone": "z1", "zone_id": "z1", "duration_s": 1}],
                        },
                    }
                ],
            }
        )
    # Conflicting type/kind markers.
    with pytest.raises(probatio.Invalid):
        validate_config(
            {
                "zones": zones,
                "sequences": [
                    {
                        "id": "s",
                        "root": {
                            "type": "serial",
                            "kind": "parallel",
                            "steps": [{"zone": "z1", "duration_s": 1}],
                        },
                    }
                ],
            }
        )


def test_max_sequence_depth_rejected() -> None:
    """Max sequence depth rejected."""
    zones = [{"id": "z1", "entity_id": "switch.v1"}]
    leaf = {"zone": "z1", "duration_s": 1}
    for _ in range(20):
        leaf = {"type": "serial", "steps": [leaf]}
    with pytest.raises(probatio.Invalid):
        validate_config({"zones": zones, "sequences": [{"id": "s", "root": leaf}]})


def test_config_warnings() -> None:
    """Config warnings."""
    config = validate_config(
        {
            "zones": [
                {"id": "z1", "name": "No flow", "entity_id": "switch.v1"},
                {
                    "id": "z2",
                    "name": "Zero flow",
                    "entity_id": "switch.v2",
                    "emitters": [{"type": "drip", "flow_lpm": 0}],
                },
            ]
        }
    )
    warnings = config_warnings(config)
    assert any("'No flow'" in item for item in warnings)
    assert any("'Zero flow'" in item for item in warnings)
    assert any("No sequences" in item for item in warnings)


def test_invalid_version_and_types() -> None:
    """Invalid version and types."""
    with pytest.raises(probatio.Invalid):
        validate_config({"version": 2})
    with pytest.raises(probatio.Invalid):
        validate_config({"zones": "not-a-list"})
    with pytest.raises(probatio.Invalid):
        validate_config(
            {
                "zones": [
                    {
                        "id": "z1",
                        "entity_id": "switch.v1",
                        "max_runtime_s": "long",
                    }
                ]
            }
        )
