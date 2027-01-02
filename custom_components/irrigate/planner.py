"""Pure sequence planner and static analysis for Irrigate."""

import itertools
from typing import Any

from .hydraulics import compute_zone_metrics, zone_flow_lpm

_EPSILON = 1e-6


def _scaled_leaves(
    node: dict[str, Any],
    factor: float,
    origin: float,
    zone_durations: dict[str, float] | None = None,
) -> tuple[list[dict[str, Any]], float]:
    """Return (leaves, end) for a tree node starting at origin."""
    if node["kind"] == "zone":
        if zone_durations is not None and node["zone_id"] in zone_durations:
            duration = float(zone_durations[node["zone_id"]])
        else:
            duration = float(node["duration_s"]) * factor
        end = origin + duration
        if duration <= _EPSILON:
            return [], end
        return [
            {
                "zone_id": node["zone_id"],
                "start_s": origin,
                "end_s": end,
                "duration_s": duration,
            }
        ], end

    if node["kind"] == "serial":
        cursor = origin
        leaves: list[dict[str, Any]] = []
        for step in node["steps"]:
            step_leaves, cursor = _scaled_leaves(step, factor, cursor, zone_durations)
            leaves.extend(step_leaves)
        return leaves, cursor

    # parallel
    leaves = []
    end_time = origin
    for step in node["steps"]:
        step_leaves, step_end = _scaled_leaves(step, factor, origin, zone_durations)
        leaves.extend(step_leaves)
        end_time = max(end_time, step_end)
    return leaves, end_time


def _makespan(node: dict[str, Any]) -> float:
    if node["kind"] == "zone":
        return float(node["duration_s"])
    if node["kind"] == "serial":
        return sum(_makespan(step) for step in node["steps"])
    return max((_makespan(step) for step in node["steps"]), default=0.0)


def _intervals_overlap(
    leaves: list[dict[str, Any]], predicate
) -> list[list[dict[str, Any]]]:
    """Return overlapping interval pairs that satisfy predicate(a, b)."""
    relevant = [leaf for leaf in leaves if predicate(leaf)]
    return [
        [first, second]
        for i, first in enumerate(relevant)
        for second in relevant[i + 1 :]
        if first["start_s"] < second["end_s"] - _EPSILON
        and second["start_s"] < first["end_s"] - _EPSILON
    ]


def _hydraulic_paths(
    config: dict[str, Any],
    zone: dict[str, Any],
    controllers_by_id: dict[str, dict[str, Any]],
    roots: list[str],
) -> tuple[list[str], list[tuple[str, str]]] | None:
    """Return (nodes, edges) upstream from a zone's supply point."""
    incoming: dict[str, list[str]] = {}
    for edge in config["hydraulics"]["edges"]:
        incoming.setdefault(edge["to"], []).append(edge["from"])
    node_ids = {node["id"] for node in config["hydraulics"]["nodes"]}
    supply = zone["supply_node"]
    if supply is None and zone["controller_id"] is not None:
        controller = controllers_by_id.get(zone["controller_id"])
        if controller is not None:
            supply = controller["supply_node"]
    if supply is None and len(roots) == 1:
        supply = roots[0]
    if supply is None or supply not in node_ids:
        return None

    nodes: list[str] = []
    edges: list[tuple[str, str]] = []
    seen_nodes: set[str] = set()
    seen_edges: set[tuple[str, str]] = set()
    stack = [supply]
    while stack:
        current = stack.pop()
        if current in seen_nodes:
            continue
        seen_nodes.add(current)
        nodes.append(current)
        for upstream in incoming.get(current, []):
            edge_key = (upstream, current)
            if edge_key not in seen_edges:
                seen_edges.add(edge_key)
                edges.append(edge_key)
            if upstream not in seen_nodes:
                stack.append(upstream)
    return nodes, edges


def analyze_plan(  # noqa: C901
    config: dict[str, Any], leaves: list[dict[str, Any]]
) -> dict[str, list[str]]:
    """Check a planned run for conflicts, limits and hydraulic overloads."""
    errors: list[str] = []
    warnings: list[str] = []

    zones_by_id = {zone["id"]: zone for zone in config["zones"]}
    controllers_by_id = {
        controller["id"]: controller for controller in config["controllers"]
    }

    # A zone may never be opened twice at the same time.
    overlap_pairs = _intervals_overlap(leaves, lambda leaf: True)
    reported_zones: set[tuple[str, int, int]] = set()
    for first, second in overlap_pairs:
        if first["zone_id"] != second["zone_id"]:
            continue
        key = (first["zone_id"], round(first["start_s"]), round(second["start_s"]))
        if key in reported_zones:
            continue
        reported_zones.add(key)
        zone = zones_by_id.get(first["zone_id"])
        name = zone["name"] if zone else first["zone_id"]
        errors.append(
            f"Zone '{name}' is active in overlapping steps "
            f"({first['start_s']:.0f}s-{first['end_s']:.0f}s and "
            f"{second['start_s']:.0f}s-{second['end_s']:.0f}s)"
        )

    # Max runtime per zone.
    for leaf in leaves:
        zone = zones_by_id.get(leaf["zone_id"])
        if zone is None:
            continue
        max_runtime = zone.get("max_runtime_s")
        if (
            max_runtime is not None
            and leaf["duration_s"] > float(max_runtime) + _EPSILON
        ):
            warnings.append(
                f"Zone '{zone['name']}' runs for {leaf['duration_s']:.0f}s, "
                f"above its maximum of {float(max_runtime):.0f}s"
            )

    # Controller concurrency limits.
    for controller in config["controllers"]:
        limit = controller.get("max_parallel_zones")
        if limit is None:
            continue
        controller_zones = {
            zone["id"]
            for zone in config["zones"]
            if zone["controller_id"] == controller["id"]
        }
        relevant = [leaf for leaf in leaves if leaf["zone_id"] in controller_zones]
        max_concurrent = 0
        for leaf in relevant:
            instant = leaf["start_s"]
            concurrent = sum(
                1
                for other in relevant
                if other["start_s"] <= instant + _EPSILON
                and other["end_s"] > instant + _EPSILON
            )
            max_concurrent = max(max_concurrent, concurrent)
        if max_concurrent > int(limit):
            warnings.append(
                f"Controller '{controller['name']}' runs {max_concurrent} zones concurrently, "
                f"above its limit of {limit}"
            )

    # Hydraulic flow budget.
    hydraulic_nodes = config["hydraulics"]["nodes"]
    edges = config["hydraulics"]["edges"]
    if not hydraulic_nodes:
        return {"errors": errors, "warnings": warnings}

    parent_ids = {edge["to"] for edge in edges}
    roots = [node["id"] for node in hydraulic_nodes if node["id"] not in parent_ids]
    nodes_by_id = {node["id"]: node for node in hydraulic_nodes}
    edge_lookup: dict[tuple[str, str], dict[str, Any]] = {}
    for edge in edges:
        edge_lookup[(edge["from"], edge["to"])] = edge

    zone_flows: dict[str, float | None] = {}
    zone_paths: dict[str, tuple[list[str], list[tuple[str, str]]] | None] = {}
    unknown_flow_zones: set[str] = set()
    for leaf in leaves:
        zone = zones_by_id.get(leaf["zone_id"])
        if zone is None:
            continue
        if leaf["zone_id"] not in zone_flows:
            zone_flows[leaf["zone_id"]] = zone_flow_lpm(zone)
            zone_paths[leaf["zone_id"]] = _hydraulic_paths(
                config, zone, controllers_by_id, roots
            )
        if zone_flows[leaf["zone_id"]] is None:
            unknown_flow_zones.add(leaf["zone_id"])

    if unknown_flow_zones:
        names = ", ".join(sorted(zones_by_id[z]["name"] for z in unknown_flow_zones))
        warnings.append(
            f"Flow rate is unknown for: {names}; hydraulic capacity checks skip these zones"
        )

    # Sweep over each time segment where the active zone set is constant.
    times = sorted(
        {leaf["start_s"] for leaf in leaves} | {leaf["end_s"] for leaf in leaves}
    )
    max_node_demand: dict[str, float] = {}
    max_edge_demand: dict[tuple[str, str], float] = {}
    for start, end in itertools.pairwise(times):
        if end - start <= _EPSILON:
            continue
        active = [
            leaf["zone_id"]
            for leaf in leaves
            if leaf["start_s"] <= start + _EPSILON and leaf["end_s"] >= end - _EPSILON
        ]
        node_demand: dict[str, float] = {}
        edge_demand: dict[tuple[str, str], float] = {}
        for zone_id in set(active):
            flow = zone_flows.get(zone_id)
            path = zone_paths.get(zone_id)
            if flow is None or path is None:
                continue
            path_nodes, path_edges = path
            for node_id in path_nodes:
                node_demand[node_id] = node_demand.get(node_id, 0.0) + flow
            for edge_key in path_edges:
                edge_demand[edge_key] = edge_demand.get(edge_key, 0.0) + flow
        for node_id, demand in node_demand.items():
            max_node_demand[node_id] = max(max_node_demand.get(node_id, 0.0), demand)
        for edge_key, demand in edge_demand.items():
            max_edge_demand[edge_key] = max(max_edge_demand.get(edge_key, 0.0), demand)

    for node_id, demand in max_node_demand.items():
        node = nodes_by_id[node_id]
        capacity = node.get("max_flow_lpm")
        if capacity is not None and demand > float(capacity) + _EPSILON:
            warnings.append(
                f"Hydraulic {node['kind']} '{node['name']}' needs {demand:.1f} L/min, "
                f"above its limit of {float(capacity):.1f} L/min"
            )
    for (source, target), demand in max_edge_demand.items():
        edge = edge_lookup[(source, target)]
        capacity = edge.get("max_flow_lpm")
        if capacity is not None and demand > float(capacity) + _EPSILON:
            warnings.append(
                f"Connection '{nodes_by_id[source]['name']}' -> '{nodes_by_id[target]['name']}' "
                f"needs {demand:.1f} L/min, above its limit of {float(capacity):.1f} L/min"
            )

    return {"errors": errors, "warnings": warnings}


def build_plan(
    config: dict[str, Any],
    sequence_id: str,
    *,
    scale: float | None = None,
    duration_s: float | None = None,
    zone_durations: dict[str, float] | None = None,
) -> dict[str, Any]:
    """Build an executable plan for a sequence.

    Either multiply all leaf durations by ``scale``, scale them uniformly so
    the whole sequence takes exactly ``duration_s`` seconds, or replace each
    zone step duration with the value from ``zone_durations``.
    """
    if zone_durations is not None and (scale is not None or duration_s is not None):
        raise ValueError("zone_durations cannot be combined with scale or duration_s")
    sequences_by_id = {sequence["id"]: sequence for sequence in config["sequences"]}
    sequence = sequences_by_id.get(sequence_id)
    if sequence is None:
        raise ValueError(f"unknown sequence '{sequence_id}'")

    if zone_durations is not None:
        for zone_id, duration in zone_durations.items():
            if (
                isinstance(duration, bool)
                or not isinstance(duration, int | float)
                or duration < 0
            ):
                raise ValueError(
                    f"zone_durations for '{zone_id}' must be a non-negative number"
                )

    root = sequence["root"]
    base_duration = _makespan(root)
    if duration_s is not None:
        if duration_s < 0:
            raise ValueError("duration_s must be >= 0")
        factor = duration_s / base_duration if base_duration > _EPSILON else 1.0
    else:
        factor = 1.0 if scale is None else float(scale)
        if factor <= 0:
            raise ValueError("scale must be > 0")

    raw_leaves, end_time = _scaled_leaves(root, factor, 0.0, zone_durations)
    zones_by_id = {zone["id"]: zone for zone in config["zones"]}
    leaves: list[dict[str, Any]] = []
    for leaf in sorted(raw_leaves, key=lambda item: (item["start_s"], item["zone_id"])):
        zone = zones_by_id.get(leaf["zone_id"])
        leaves.append(
            {
                "zone_id": leaf["zone_id"],
                "zone_name": zone["name"] if zone else leaf["zone_id"],
                "start_s": round(leaf["start_s"], 3),
                "end_s": round(leaf["end_s"], 3),
                "duration_s": round(leaf["duration_s"], 3),
            }
        )

    zone_totals: dict[str, float] = {}
    for leaf in leaves:
        zone_totals[leaf["zone_id"]] = (
            zone_totals.get(leaf["zone_id"], 0.0) + leaf["duration_s"]
        )

    # Analysis uses unrounded values for accurate overlap detection.
    analysis_leaves = [
        {**leaf, "start_s": leaf["start_s"], "end_s": leaf["end_s"]}
        for leaf in raw_leaves
    ]
    analysis = analyze_plan(config, analysis_leaves)

    return {
        "sequence_id": sequence_id,
        "sequence_name": sequence["name"],
        "scale": factor,
        "total_duration_s": round(end_time, 3),
        "leaves": leaves,
        "zone_totals": {key: round(value, 3) for key, value in zone_totals.items()},
        "zone_metrics": compute_zone_metrics(config),
        "analysis": analysis,
    }


def format_duration(seconds: float) -> str:
    """Format seconds as H:MM:SS or M:SS for human-readable messages."""
    seconds = round(seconds)
    hours, remainder = divmod(seconds, 3600)
    minutes, secs = divmod(remainder, 60)
    if hours:
        return f"{hours}:{minutes:02d}:{secs:02d}"
    return f"{minutes}:{secs:02d}"
