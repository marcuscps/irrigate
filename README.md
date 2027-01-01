# Irrigate

A Home Assistant custom integration for garden irrigation.

Irrigate aims to be a simpler, more flexible alternative to
[Irrigation Unlimited](https://github.com/rgc99/irrigation_unlimited):

- Zones, reusable sequences (serial/parallel trees), schedules and runtime
  policies are separate concepts.
- Ad-hoc runs with a manual duration or a weather/ET-derived runtime.
- Optional hydraulic model (source, pump, pipes, emitters) with flow-budget
  and coverage checks.
- A visual configurator served by the integration itself (no add-on required).

## Status

Phase 1 foundation is in place:

- A backend configuration schema with validation, normalisation and
  consistency warnings (`schema.py`).
- A pure-Python planner and hydraulic analysis engine (`planner.py`,
  `hydraulics.py`).
- An admin-only WebSocket API and sidebar panel registration (`websocket_api.py`,
  `panel.py`).
- A minimal single-instance config flow; configuration is edited in the panel
  (`config_flow.py`).
- A Lit configurator panel with forms for zones, areas, controllers,
  sequences, schedules and hydraulics, an interactive zoom/pan layout preview
  with reset, read-only hydraulic schematics and a timeline preview (`frontend/`).

Not yet implemented: executing runs on valve entities, schedule triggering,
weather/ET runtime calculation, coverage heatmaps, pressure/friction
calculations and runtime telemetry. Schedules and hydraulics are currently
configuration and analysis data only.

The integration targets Home Assistant `dev` (2027.1 at the time of writing).
It uses `probatio` for validation, which replaces `voluptuous` in that
release, so it is not expected to load on older Home Assistant versions.

## Installation

This is a custom integration and is not in the default HACS repository yet.
Until a release is published:

1. Copy `custom_components/irrigate` into your Home Assistant
   `config/custom_components/irrigate` directory.
2. Restart Home Assistant.
3. Go to **Settings → Devices & services → Add integration** and add
   **Irrigate**.
4. Open **Irrigate** in the sidebar. The panel is admin-only.

The integration creates one config entry. The panel stores the whole
configuration document in that entry's options, so the backend remains the
single source of truth for validation and timeline calculations.

## Configuration model

The configurator edits a single JSON document. Every field except a zone's
`id` and `entity_id` is optional, and geometry/hydraulics are optional too.
A minimal configuration is just a zone bound to a valve entity:

```json
{
  "zones": [
    {
      "id": "lawn",
      "name": "Lawn",
      "entity_id": "switch.valve_lawn",
      "flow_lpm": 12,
      "max_runtime_s": 1800
    }
  ]
}
```

The normalized document contains these top-level sections:

- `zones` — `id`, `name`, `entity_id`, optional `controller_id`,
  `supply_node`, `allow_manual`, `max_runtime_s`, `flow_lpm` and `emitters`.
  An emitter is `sector` (`position`, `radius`, `sweep_deg`, `azimuth_deg`),
  `rect` (`position`, `width`, `length`, `rotation_deg`) or `drip` (`position`,
  defaulting to `[0, 0]` for configs saved before drippers had coordinates, and
  drawn as a point dripper in the layout preview); each has a `flow_lpm` and
  optional `area_id`. Emitters can be copied or moved between zones with
  **Copy**/**Cut** and **Paste emitter**, using a versioned JSON payload on the
  clipboard with an in-app fallback. If emitters are present, the sum of their
  flows is used for the zone and an explicit `flow_lpm` must match it.
- `areas` — `id`, `name`, optional `color` (hex, used in the layout preview),
  shape (`rect`, `circle` or `polygon`), optional `subareas` (named, coloured
  subshapes drawn over the area in declaration order, so later overlapping
  subareas cover earlier ones, which can be copied or moved between areas with
  **Copy**/**Cut** and **Paste subarea**), optional `cutouts` (a list of subshapes
  excluded from the area, which can be copied or moved between areas with
  **Copy**/**Cut** and **Paste cutout**) and optional `target_mm_per_day`. A `rect` shape also
  accepts `rotation_deg` (default 0, clockwise around its centre). A `circle`
  shape accepts `sweep_deg` (default 360, full circle) and `azimuth_deg`
  (default 0, north, clockwise) to define a sector. Areas are used for layout
  drawing and precipitation metrics.
- `controllers` — `id`, `name`, optional `master_valve`, `supply_node`,
  `preamble_s`, `postamble_s`, `inter_zone_delay_s` and
  `max_parallel_zones`.
- `sequences` — `id`, `name`, and a recursive `root` step tree. A group step
  has `kind`/`type` `serial` or `parallel` and a non-empty `steps` list; a
  zone step has `zone` (or `zone_id`) and `duration_s`. Groups can be nested.
  For convenience, a step without `type`/`kind` is treated as a zone step, and
  the normalised output always uses `kind`. Sequences can be copied, cut and
  pasted with **Copy**/**Cut** and **Paste sequence** using the same versioned
  clipboard payload. Groups in the run tree can be expanded or collapsed, and
  run-tree steps can be reordered by dragging the dotted handle.
- `schedules` — `id`, `name`, `enabled`, `sequence_id`, `when` (`time` with
  `HH:MM`, or `sun` with `sunrise`/`sunset` and `offset_s`), optional `months`
  (1–12 or `jan`–`dec`), `weekdays` (0–6 or `mon`–`sun`), `anchor`
  (`start` or `finish`) and `runtime` (`fixed`, `scale` with `factor`, or
  `duration` with `duration_s`). Schedules can be copied, cut and pasted with
  **Copy**/**Cut** and **Paste schedule** using a versioned clipboard payload.
- `hydraulics` — `nodes` (`source`, `rainwater`, `reservoir`, `pump` or
  `manifold`, with optional `max_flow_lpm`, `pressure_bar`, `max_pressure_bar`,
  `volume_l`) and directed `edges` (`from`, `to`, optional `max_flow_lpm`,
  `length_m`, `diameter_mm`). The `rainwater` node represents a rainwater
  harvesting system; `rainwater` and `reservoir` nodes accept an optional
  `volume_l`. The network must be acyclic; nodes may have multiple
  incoming edges so feeds can merge (for example mains and rainwater into a
  reservoir). The Hydraulics schematic also shows each zone as a demand node
  connected from its resolved supply point (zone `supply_node`, else its
  controller's `supply_node`, else the single network root), with its emitters
  branching below it as dashed derived links.

## Panel and WebSocket API

The panel is registered at `/irrigate` with the
`irrigate-configurator` web component and the static bundle
`custom_components/irrigate/www/irrigate-configurator.js`.

All commands are admin-only and accept an optional `entry_id` (the single
entry is used when omitted):

| Command | Purpose |
| --- | --- |
| `irrigate/config/get` | Return the stored config, entry id and config warnings. |
| `irrigate/config/save` | Validate, persist and return the normalized config. |
| `irrigate/timeline/preview` | Build and analyse a timeline for a sequence without saving. |

On setup, stored configurations are normalized and saved back when fields were
defaulted, such as missing point-dripper coordinates. If a stored configuration
cannot be validated, the panel starts with an empty configuration and
`irrigate/config/get` includes the validation error as a warning; the invalid
stored options are left untouched until replaced.

`irrigate/timeline/preview` takes `sequence_id` and optionally `config`
(validate an unsaved draft), `scale` or `duration_s` (uniformly scale the
sequence to an exact total length). The planner returns absolute leaf
intervals, zone totals, per-zone flow/area/precipitation metrics and analysis
errors/warnings. Analysis currently checks:

- the same zone being active in overlapping steps (error);
- a zone running longer than `max_runtime_s`;
- controller `max_parallel_zones` concurrency limits;
- hydraulic node and edge `max_flow_lpm` budgets over concurrent steps;
- zones with unknown flow rates (flow checks skipped with a warning).

## Development

The repository is developed against Home Assistant Core in a dev container,
mounted at `config/irrigate` and exposed to Home Assistant through a symlink:

```text
config/custom_components/irrigate -> ../irrigate/custom_components/irrigate
```

Repository layout:

```text
custom_components/irrigate/   Home Assistant integration (backend + built panel bundle)
frontend/                     Lit + TypeScript source for the configurator
tests/                        Schema, planner and Home Assistant integration tests
```

Run the Python checks from the repository root using Home Assistant's Python
environment (for example `/home/vscode/.local/ha-venv/bin/python`):

```bash
python -m pytest tests
ruff check custom_components/irrigate tests
ruff format --check custom_components/irrigate tests
```

The repository ships `pytest.ini` enabling Home Assistant's `pytest-homeassistant`
fixtures. Integration tests live in `tests/test_integration.py` and exercise the
config flow, panel registration, options flow, admin check and WebSocket
commands against a real test Home Assistant instance.

Build the panel bundle after changing anything under `frontend/src`:

```bash
cd frontend
npm install
npm run typecheck
npm run build
```

The build writes the tracked bundle to
`custom_components/irrigate/www/irrigate-configurator.js`; commit the rebuilt
bundle together with frontend changes. `npm run dev` rebuilds on change.
