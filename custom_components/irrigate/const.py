import voluptuous as vol

from homeassistant.const import Platform

# Base component constants

DOMAIN = "irrigate"
NAME = "Irrigate"
VERSION = 0
MINOR_VERSION = 1
ISSUE_URL = "https://github.com/marcuscps/irrigate/issues"

# Platforms
PLATFORMS = [
    # Platform.BINARY_SENSOR,
    # Platform.BUTTON,
    # Platform.DEVICE_TRACKER,
    # Platform.NUMBER,
    # Platform.SENSOR,
    # Platform.SWITCH,
]

# Configuration

CONF_DURATION = "duration"
CONF_ENTITY_ID = "entity_id"
CONF_ID = "id"
CONF_NAME = "name"
CONF_PARALLEL = "parallel"
CONF_SEQUENCES = "sequences"
CONF_SERIAL = "serial"
CONF_ZONE_ID = "zone_id"
CONF_ZONES = "zones"

STARTUP_MESSAGE = f"""
-------------------------------------------------------------------
{NAME}
Version: {VERSION}
This is a custom integration!
If you have any issues with this you need to open an issue here:
{ISSUE_URL}
-------------------------------------------------------------------
"""

# Configuration Schemas

SCHEMA_ZONE = vol.Schema(
    {
        vol.Required(CONF_ID): str,
        vol.Required(CONF_NAME): str,
        vol.Required(CONF_ENTITY_ID): str,
        # vol.Optional(CONF_ZONES, default=[]): [vol.Self],
    }
)

SCHEMA_SEQUENCE_ITEM = vol.Schema(
    {vol.Required(CONF_ZONE_ID): str, vol.Required(CONF_DURATION): int}
)

SCHEMA_SEQUENCE = vol.Schema(
    {
        vol.Required(CONF_ID): str,
        vol.Optional(CONF_SERIAL): [SCHEMA_SEQUENCE_ITEM],
        vol.Optional(CONF_PARALLEL): [SCHEMA_SEQUENCE_ITEM],
    }
)

SCHEMA_SETTINGS = vol.Schema(
    {
        vol.Required(CONF_ZONES): str,
        vol.Required(CONF_SEQUENCES): str,
    }
)

SCHEMA_CONFIG = vol.Schema(
    {DOMAIN: SCHEMA_SETTINGS},
    extra=vol.ALLOW_EXTRA,
)


# irrigate:
#   zone_template:
#     allow_manual: true
#   zones:
#     - name: "Back Garden"
#       entity_id: switch.irrigation_valve_back_garden_main
#       zones:
#         - id: right
#           name: "Right"
#           entity_id: switch.irrigation_valve_back_garden_right
#           zones:
#             - id: right_1
#               name: "Right 1"
#               entity_id: switch.irrigation_valve_back_garden_right_zone_1
#             - id: right_2
#               name: "Right 2"
#               entity_id: switch.irrigation_valve_back_garden_right_zone_2
#             - id: right_3
#               name: "Right 3"
#               entity_id: switch.irrigation_valve_back_garden_right_zone_3
#             - id: right_4
#               name: "Right 4"
#               entity_id: switch.irrigation_valve_back_garden_right_zone_4
#         - id: left
#           name: "Left"
#           entity_id: switch.irrigation_valve_back_garden_left
#           zones:
#             - id: left_1
#               name: "Left 1"
#               entity_id: switch.irrigation_valve_back_garden_left_zone_1
#             - id: left_2
#               name: "Left 2"
#               entity_id: switch.irrigation_valve_back_garden_left_zone_2
#             - id: left_3
#               name: "Left 3"
#               entity_id: switch.irrigation_valve_back_garden_left_zone_3
#             - id: left_4
#               name: "Left 4"
#               entity_id: switch.irrigation_valve_back_garden_left_zone_4
#   sequences:
#     - id: seq_1
#       serial:
#         - zone_id: right_1
#           duration: "00:10"
#         - zone_id: left_1
#           duration: "00:10"
#         - parallel:
#           - zone_id: right_2
#             duration: "00:10"
#           - zone_id: left_2
#             duration: "00:20"
#         - zone_id: right_3
#           duration: "00:10"
#         - zone_id: left_3
#           duration: "00:10"
#     - id: seq_2
#       serial:
#         - zone_id: right_1
#           duration: "00:10"
#         - zone_id: left_1
#           duration: "00:10"
#         - parallel:
#           - serial:
#             - zone_id: right_2
#               duration: "00:10"
#             - zone_id: left_2
#               duration: "00:15"
#           - serial:
#             - zone_id: right_3
#               duration: "00:15"
#             - zone_id: left_3
#               duration: "00:20"
#     - id: seq_3
#       serial:
#         - parallel:
#           - zone_id: right_1
#             duration: "00:10"
#           - zone_id: left_1
#             duration: "00:15"
#           - serial:
#             - zone_id: right_2
#               duration: "00:20"
#             - zone_id: left_2
#               duration: "00:25"
#         - zone_id: right_3
#           duration: "00:30"
#         - zone_id: left_3
#           duration: "00:40"
#   schedules:
#     - name: Summer
#       delay: "00:01"
#       month: [jun, jul, aug]
#       anchor: finish
#       time:
#         sun: "sunrise"
#       sequence_id: seq_1
#     - name: Winter
#       delay: "00:01"
#       month: [dec, jan, feb]
#       anchor: finish
#       time:
#         sun: "sunrise"
#       sequence_id: seq_2
#     - name: "Others"
#       delay: "00:01"
#       month: [mar, apr, may, sep, oct, nov]
#       anchor: finish
#       time:
#         sun: "sunrise"
#       sequence_id: seq_3
