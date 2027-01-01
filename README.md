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

Implemented:

- A backend configuration schema with validation, normalisation and
  consistency warnings (`schema.py`).
- A pure-Python planner and hydraulic analysis engine (`planner.py`,
  `hydraulics.py`).
- An admin-only WebSocket API and sidebar panel registration (`websocket_api.py`,
  `panel.py`).
- A minimal single-instance config flow; configuration is edited in the panel
  (`config_flow.py`).
- A runtime engine (`runtime.py`) that executes sequences and manual zone runs,
  controls zone valves, controller master valves and hydraulic pumps with
  shared reference-counted actuators, and supports pause, resume and cancel.
- Native sequence run-state sensors (`sensor.py`), run services (`services.py`)
  and persisted structured run history with safe restart/shutdown recovery.
- A Lit configurator panel with forms for zones, areas, controllers,
  sequences, schedules and hydraulics, an interactive zoom/pan layout preview
  with reset, read-only hydraulic schematics, a timeline preview, live run
  controls (sequence Start buttons and a zone header play dialog for ad-hoc
  zone runs) and recorded-run timeline cards (`frontend/`).

Not yet implemented: schedule triggering, weather/ET runtime calculation,
coverage heatmaps, pressure/friction calculations, reservoir level prediction
and HACS/release packaging. Schedules and hydraulic analysis remain
configuration and planning data only.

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
  `supply_node`, `allow_manual`, `max_runtime_s`, `flow_lpm`,
  `flow_entity_id` (optional measured-flow sensor) and `emitters`.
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
  `manifold`, with optional `entity_id`, `max_flow_lpm`, `pressure_bar`,
  `max_pressure_bar`, `volume_l`) and directed `edges` (`from`, `to`, optional
  `max_flow_lpm`, `length_m`, `diameter_mm`). A `pump` node's `entity_id` is
  actuated by runs; other node entities are reserved for future monitoring. The `rainwater` node represents a rainwater
  harvesting system; `rainwater` and `reservoir` nodes accept an optional
  `volume_l`. The network must be acyclic; nodes may have multiple
  incoming edges so feeds can merge (for example mains and rainwater into a
  reservoir). The Hydraulics schematic also shows each zone as a demand node
  connected from its resolved supply point (zone `supply_node`, else its
  controller's `supply_node`, else the single network root), with its emitters
  branching below it as dashed derived links.

## Runtime

The runtime executes saved configuration only; unsaved panel changes do not
affect saved runs. Each configured sequence gets a sensor entity
(`sensor.<sequence>` with unique id `<entry_id>_<sequence_id>`) whose enum
state is `idle`, `running` or `paused`. Attributes expose the active run id,
started time, elapsed and remaining seconds, progress, active/open zones,
design and measured flow, volume, warnings, and the last run summary, so
native Home Assistant history and Timeline Preview can chart run state.

Run behaviour:

- A run acquires its zone valves plus any upstream hydraulic pump entities and
  controller master valves. Pumps open first, then master valves, then zone
  valves; zone valves close first, then master valves, then pumps.
- Shared actuators (pumps and master valves used by more than one run or zone)
  are reference-counted: they open on the first acquisition and close only
  when the last holder releases them.
- Controller `preamble_s` opens shared hardware before the zone and
  `postamble_s` keeps it open after the zone closes. The run total length
  includes preamble and postamble.
- Pause immediately closes all valves/pumps for the run and freezes the
  remaining time. Resume reopens the currently active valves and continues
  with the remaining durations; pause time is recorded as wall-clock pause
  bands. Cancel closes everything and records the run as `cancelled`.
- Runs reject overlapping use of the same zone, repeated runs of the same
  sequence, `max_runtime_s` overruns, zones with `allow_manual: false`, and
  controller `max_parallel_zones` violations.
- On Home Assistant shutdown or unload, active runs are marked `interrupted`
  and all configured and active actuators are force-closed in close order. A
  stored active run found on startup (for example after a crash) is recorded as
  `interrupted` and its actuators are force-closed before new runs are accepted.
  Runs are never auto-resumed.
- When a zone has `flow_entity_id`, the current sensor value is read and
  converted to L/min (L/min, L/h, m³/h, mL/min and gal/min are supported) for
  live measured flow. Designed volume is integrated from zone flow rates and
  actual valve-open wall time. Both are exposed in run status, sensor
  attributes and history.
- The latest 100 finished/interrupted runs are persisted in Home Assistant
  storage with actual wall-clock zone intervals and pause bands, and exposed
  through the panel and WebSocket API.

Services (all responses are optional; omit `run_id` to control all applicable
runs):

| Service | Fields | Purpose |
| --- | --- | --- |
| `irrigate.start_sequence` | `sequence_id`, optional `scale` or `duration_s` | Start a configured sequence. |
| `irrigate.start_zone` | `zone_id`, `duration_s` | Start a manual zone run. |
| `irrigate.pause_run` | optional `run_id` | Pause and close valves, preserving remaining time. |
| `irrigate.resume_run` | optional `run_id` | Resume paused runs with remaining durations. |
| `irrigate.cancel_run` | optional `run_id` | Cancel and close all valves. |

Runtime events `irrigate_run_started`, `irrigate_run_state_changed` and
`irrigate_run_finished` are fired on the Home Assistant event bus.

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
| `irrigate/runtime/status` | Return active runs and per-sequence sensor state. |
| `irrigate/runtime/history` | Return recent finished/interrupted runs (optional `sequence_id`, `limit`). |
| `irrigate/runtime/start_sequence` | Start a saved sequence (optional `scale` or `duration_s`). |
| `irrigate/runtime/start_zone` | Start a saved zone manually for `duration_s`. |
| `irrigate/runtime/pause` | Pause a run by `run_id`, or all running runs. |
| `irrigate/runtime/resume` | Resume a run by `run_id`, or all paused runs. |
| `irrigate/runtime/cancel` | Cancel a run by `run_id`, or all active runs. |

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
fixtures. Integration tests live in `tests/test_integration.py` (config flow,
panel registration, options flow, admin check and config/preview WebSocket
commands) and `tests/test_runtime.py` (actuator ordering, shared refcounting,
pause/resume/cancel, flow conversion, validation, crash/shutdown recovery,
sequence sensors, services and runtime WebSocket commands) against a real test
Home Assistant instance.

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
