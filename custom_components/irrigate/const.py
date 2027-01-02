"""Constants for the Irrigate integration."""

DOMAIN = "irrigate"
NAME = "Irrigate"
VERSION = "0.1.0"
ISSUE_URL = "https://github.com/marcuscps/irrigate/issues"

CONF_CONFIG = "config"

PANEL_URL_PATH = DOMAIN
STATIC_URL_BASE = "/irrigate_static"
PANEL_ELEMENT = "irrigate-configurator"
PANEL_MODULE = "irrigate-configurator.js"
PANEL_TITLE = "Irrigate"
PANEL_ICON = "mdi:sprinkler-variant"

EVENT_RUN_STARTED = "irrigate_run_started"
EVENT_RUN_STATE_CHANGED = "irrigate_run_state_changed"
EVENT_RUN_FINISHED = "irrigate_run_finished"
EVENT_SCHEDULE_TRIGGERED = "irrigate_schedule_triggered"

SERVICE_START_SEQUENCE = "start_sequence"
SERVICE_START_ZONE = "start_zone"
SERVICE_PAUSE_RUN = "pause_run"
SERVICE_RESUME_RUN = "resume_run"
SERVICE_CANCEL_RUN = "cancel_run"
SERVICE_TRIGGER_SCHEDULE = "trigger_schedule"

DATA_SERVICES_REGISTERED = f"{DOMAIN}_services_registered"
