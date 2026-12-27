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

Early development. The current files are a scaffold imported from an earlier
prototype and are not functional yet.

## Development

The integration is developed against Home Assistant Core inside a dev
container. The repository lives in the container's mounted config directory:

```
/Users/marcusn/src/ha-core/config/irrigate        # this repository (host)
/workspaces/ha-core/config/irrigate               # same path in the dev container
```

Home Assistant loads the component through a symlink:

```
config/custom_components/irrigate -> ../../irrigate/custom_components/irrigate
```

Run Home Assistant from the core checkout (`script/hass` in the container) or
use its virtualenv (`/home/vscode/.local/ha-venv`) for tests.

## Repository layout

```
custom_components/irrigate/   Home Assistant integration
frontend/                     Configurator web app (planned)
```
