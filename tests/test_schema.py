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
                            {
                                "type": "drip",
                                "flow_lpm": 2,
                                "position": [1, 1],
                                "area_id": "nope",
                            }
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


def test_area_rect_rotation() -> None:
    """Rectangular areas accept rotation and default it to zero."""
    config = validate_config(
        {
            "areas": [
                {
                    "id": "lawn",
                    "shape": {
                        "type": "rect",
                        "x": 1,
                        "y": 2,
                        "width": 4,
                        "height": 3,
                        "rotation_deg": -30,
                    },
                    "cutouts": [
                        {
                            "type": "rect",
                            "width": 1,
                            "height": 1,
                            "rotation_deg": 45,
                        }
                    ],
                }
            ]
        }
    )
    area = config["areas"][0]
    assert area["shape"]["rotation_deg"] == -30
    assert area["cutouts"][0]["rotation_deg"] == 45
    assert validate_config(config) == config

    defaulted = validate_config(
        {"areas": [{"id": "lawn", "shape": {"type": "rect", "width": 2, "height": 2}}]}
    )
    assert defaulted["areas"][0]["shape"]["rotation_deg"] == 0


def test_area_subareas_preserve_order_and_color() -> None:
    """Subareas are validated, normalised and kept in declaration order."""
    config = validate_config(
        {
            "areas": [
                {
                    "id": "garden",
                    "shape": {"type": "rect", "x": 0, "y": 0, "width": 10, "height": 6},
                    "subareas": [
                        {
                            "name": "Left bed",
                            "color": "#263238",
                            "shape": {
                                "type": "rect",
                                "x": 0,
                                "y": 0,
                                "width": 2,
                                "height": 6,
                            },
                        },
                        {
                            "name": "Right bed",
                            "color": "#455A64",
                            "shape": {
                                "type": "polygon",
                                "points": [[8, 0], [10, 0], [10, 6], [8, 6]],
                            },
                        },
                    ],
                }
            ]
        }
    )
    area = config["areas"][0]
    assert [subarea["name"] for subarea in area["subareas"]] == [
        "Left bed",
        "Right bed",
    ]
    assert area["subareas"][0]["color"] == "#263238"
    assert area["subareas"][1]["color"] == "#455a64"
    assert validate_config(config) == config

    with pytest.raises(probatio.Invalid) as exc_info:
        validate_config(
            {
                "areas": [
                    {
                        "id": "garden",
                        "shape": {"type": "rect", "width": 10, "height": 6},
                        "subareas": [
                            {
                                "shape": {"type": "rect", "width": 2, "height": 2},
                                "extra": 1,
                            }
                        ],
                    }
                ]
            }
        )
    assert exc_info.value.path == ["areas", "0", "subareas", "0", "extra"]


def test_area_circle_sector_and_cutouts() -> None:
    """Circular areas support sweep/azimuth and areas support cutout shapes."""
    config = validate_config(
        {
            "areas": [
                {
                    "id": "lawn",
                    "shape": {
                        "type": "circle",
                        "x": 2,
                        "y": 3,
                        "radius": 4,
                        "sweep_deg": 90,
                        "azimuth_deg": 45,
                    },
                    "cutouts": [
                        {"type": "rect", "x": 1, "y": 1, "width": 1, "height": 1},
                        {
                            "type": "circle",
                            "x": 2,
                            "y": 3,
                            "radius": 0.5,
                            "sweep_deg": 180,
                        },
                        {
                            "type": "polygon",
                            "points": [[0, 0], [1, 0], [0, 1]],
                        },
                    ],
                }
            ]
        }
    )
    area = config["areas"][0]
    assert area["shape"]["sweep_deg"] == 90
    assert area["shape"]["azimuth_deg"] == 45
    assert len(area["cutouts"]) == 3
    assert area["cutouts"][1]["sweep_deg"] == 180
    assert area["cutouts"][1]["azimuth_deg"] == 0
    assert validate_config(config) == config

    with pytest.raises(probatio.Invalid):
        validate_config(
            {
                "areas": [
                    {
                        "id": "lawn",
                        "shape": {"type": "circle", "radius": 3, "sweep_deg": 0},
                    }
                ]
            }
        )


def test_rainwater_hydraulic_source() -> None:
    """Rainwater harvesting systems are accepted as a hydraulic source with volume."""
    config = validate_config(
        {
            "hydraulics": {
                "nodes": [
                    {"id": "rain", "kind": "rainwater", "volume_l": 5000},
                    {"id": "m1", "kind": "manifold"},
                ],
                "edges": [{"from": "rain", "to": "m1"}],
            }
        }
    )
    assert config["hydraulics"]["nodes"][0]["kind"] == "rainwater"
    assert config["hydraulics"]["nodes"][0]["volume_l"] == 5000
    assert validate_config(config) == config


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
                    "edges": [
                        {"from": "a", "to": "b"},
                        {"from": "b", "to": "c"},
                        {"from": "c", "to": "a"},
                    ],
                }
            }
        )
    assert "cycle" in exc_info.value.msg


def test_hydraulic_multiple_incoming_edges_allowed() -> None:
    """Multiple feeds can merge into one node while cycles remain invalid."""
    config = validate_config(
        {
            "hydraulics": {
                "nodes": [
                    {"id": "mains", "name": "Water main", "kind": "source"},
                    {"id": "rain", "name": "Rainwater", "kind": "rainwater"},
                    {"id": "tank", "name": "Reservoir", "kind": "reservoir"},
                ],
                "edges": [
                    {"from": "mains", "to": "tank"},
                    {"from": "rain", "to": "tank"},
                ],
            }
        }
    )
    assert len(config["hydraulics"]["edges"]) == 2
    assert validate_config(config) == config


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
                        {
                            "type": "drip",
                            "flow_lpm": 2,
                            "position": [3, 4],
                            "area_id": "lawn",
                        },
                    ],
                }
            ],
        }
    )
    zone = config["zones"][0]
    assert zone["emitters"][0]["sweep_deg"] == 90
    assert zone["emitters"][0]["azimuth_deg"] == 45
    assert zone["emitters"][1]["rotation_deg"] == 90
    assert zone["emitters"][2]["position"] == [3.0, 4.0]
    assert validate_config(config) == config

    legacy = validate_config(
        {
            "zones": [
                {
                    "id": "z1",
                    "entity_id": "switch.v1",
                    "emitters": [{"type": "drip", "flow_lpm": 2}],
                }
            ]
        }
    )
    assert legacy["zones"][0]["emitters"][0]["position"] == [0.0, 0.0]
    assert validate_config(legacy) == legacy

    with pytest.raises(probatio.Invalid) as exc_info:
        validate_config(
            {
                "zones": [
                    {
                        "id": "z1",
                        "entity_id": "switch.v1",
                        "flow_lpm": 99,
                        "emitters": [
                            {"type": "drip", "flow_lpm": 2, "position": [0, 0]}
                        ],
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
                    "emitters": [{"type": "drip", "flow_lpm": 0, "position": [0, 0]}],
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


def test_weather_config_defaults_and_validation() -> None:
    """Weather defaults are normalized and invalid inputs are rejected."""
    config = validate_config({})
    assert config["weather"] == {
        "enabled": True,
        "weather_entity": None,
        "reference_et_entity": None,
        "min_temperature_entity": None,
        "max_temperature_entity": None,
        "rainfall_entity": None,
        "rainfall_effectiveness": 0.8,
    }

    configured = validate_config(
        {
            "weather": {
                "enabled": True,
                "weather_entity": "weather.home",
                "reference_et_entity": "sensor.et0",
                "min_temperature_entity": "sensor.tmin",
                "max_temperature_entity": "sensor.tmax",
                "rainfall_entity": "sensor.rain",
                "rainfall_effectiveness": 0.5,
            }
        }
    )
    assert configured["weather"]["weather_entity"] == "weather.home"
    assert configured["weather"]["rainfall_effectiveness"] == 0.5
    assert validate_config(configured) == configured

    with pytest.raises(probatio.Invalid):
        validate_config({"weather": {"rainfall_effectiveness": 1.5}})
    with pytest.raises(probatio.Invalid):
        validate_config({"weather": {"weather_entity": "bad entity"}})
    with pytest.raises(probatio.Invalid):
        validate_config({"weather": {"unknown": 1}})


def test_et_schedule_runtime_policy_validates() -> None:
    """Schedules accept the ET runtime policy alongside existing policies."""
    base = {
        "zones": [{"id": "z1", "entity_id": "switch.v1"}],
        "sequences": [
            {
                "id": "seq",
                "root": {"kind": "zone", "zone_id": "z1", "duration_s": 60},
            }
        ],
    }
    config = validate_config(
        {
            **base,
            "schedules": [
                {
                    "id": "et",
                    "sequence_id": "seq",
                    "when": {"type": "time", "time": "06:00"},
                    "runtime": {"type": "et"},
                }
            ],
        }
    )
    assert config["schedules"][0]["runtime"] == {"type": "et"}
    assert validate_config(config) == config
