"""Integration tests against a real Home Assistant test instance."""

from custom_components.irrigate.const import CONF_CONFIG, DOMAIN, PANEL_URL_PATH
from custom_components.irrigate.schema import empty_config
import pytest
from pytest_homeassistant.common import MockConfigEntry

from homeassistant import config_entries
from homeassistant.components import frontend
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType


@pytest.fixture
def hass_config_dir(hass_tmp_config_dir: str) -> str:
    """Use the repository's minimal testing config directory."""
    return hass_tmp_config_dir


async def test_config_flow_creates_entry_and_panel(
    hass: HomeAssistant,
    enable_custom_integrations: None,
) -> None:
    """The user flow creates the single entry and registers the panel."""
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": config_entries.SOURCE_USER}
    )
    assert result["type"] is FlowResultType.FORM

    result = await hass.config_entries.flow.async_configure(
        result["flow_id"], user_input={}
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["title"] == "Irrigate"
    await hass.async_block_till_done()

    entries = hass.config_entries.async_entries(DOMAIN)
    assert len(entries) == 1
    entry = entries[0]
    assert entry.options[CONF_CONFIG] == empty_config()
    assert frontend.async_panel_exists(hass, PANEL_URL_PATH)

    # A second flow aborts because Irrigate is single-instance.
    again = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": config_entries.SOURCE_USER}
    )
    assert again["type"] is FlowResultType.ABORT
    assert again["reason"] == "single_instance_allowed"


async def test_websocket_config_save_and_preview(
    hass: HomeAssistant,
    hass_ws_client,
    enable_custom_integrations: None,
) -> None:
    """Admin websocket commands read, persist and preview configuration."""
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="Irrigate",
        options={CONF_CONFIG: empty_config()},
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()

    client = await hass_ws_client(hass)

    await client.send_json_auto_id({"type": "irrigate/config/get"})
    msg = await client.receive_json()
    assert msg["success"] is True
    assert msg["result"]["entry_id"] == entry.entry_id
    assert msg["result"]["config"] == empty_config()
    assert msg["result"]["warnings"] == []

    config = {
        "zones": [
            {
                "id": "z1",
                "name": "Lawn",
                "entity_id": "switch.valve_z1",
                "emitters": [
                    {
                        "type": "sector",
                        "flow_lpm": 2,
                        "position": [0, 0],
                        "radius": 3,
                    }
                ],
            },
            {
                "id": "z2",
                "name": "Beds",
                "entity_id": "switch.valve_z2",
                "flow_lpm": 5,
            },
        ],
        "sequences": [
            {
                "id": "morning",
                "root": {
                    "type": "parallel",
                    "steps": [
                        {"zone": "z1", "duration_s": 300},
                        {"zone": "z2", "duration_s": 120},
                    ],
                },
            }
        ],
    }

    await client.send_json_auto_id(
        {
            "type": "irrigate/config/save",
            "config": config,
        }
    )
    msg = await client.receive_json()
    assert msg["success"] is True
    saved = msg["result"]["config"]
    assert saved["version"] == 1
    assert saved["zones"][0]["name"] == "Lawn"
    assert saved["zones"][1]["flow_lpm"] == 5.0
    assert entry.options[CONF_CONFIG] == saved
    assert entry.runtime_data.config == saved

    await client.send_json_auto_id(
        {
            "type": "irrigate/config/save",
            "config": {
                "zones": [
                    {
                        "id": "z1",
                        "entity_id": "switch.valve_z1",
                        "flow_lpm": 99,
                        "emitters": [
                            {"type": "drip", "flow_lpm": 2, "position": [0, 0]}
                        ],
                    }
                ]
            },
        }
    )
    msg = await client.receive_json()
    assert msg["success"] is False
    assert msg["error"]["code"] == "invalid_config"
    assert "zones.0.flow_lpm" in msg["error"]["message"]

    await client.send_json_auto_id(
        {
            "type": "irrigate/timeline/preview",
            "sequence_id": "morning",
            "config": config,
        }
    )
    msg = await client.receive_json()
    assert msg["success"] is True
    plan = msg["result"]
    assert plan["total_duration_s"] == 300
    assert plan["zone_totals"] == {"z1": 300.0, "z2": 120.0}
    assert plan["analysis"] == {"errors": [], "warnings": []}
    assert plan["config_warnings"] == []
    assert plan["zone_metrics"]["z1"]["flow_lpm"] == 2.0

    await client.send_json_auto_id(
        {
            "type": "irrigate/timeline/preview",
            "sequence_id": "morning",
            "config": config,
            "duration_s": 600,
        }
    )
    msg = await client.receive_json()
    assert msg["success"] is True
    assert msg["result"]["scale"] == 2.0
    assert msg["result"]["total_duration_s"] == 600

    await client.send_json_auto_id(
        {
            "type": "irrigate/timeline/preview",
            "sequence_id": "missing",
        }
    )
    msg = await client.receive_json()
    assert msg["success"] is False
    assert msg["error"]["code"] == "invalid_request"


async def test_options_flow_points_to_panel(
    hass: HomeAssistant,
    enable_custom_integrations: None,
) -> None:
    """The options flow aborts so editing happens in the panel."""
    entry = MockConfigEntry(domain=DOMAIN, options={CONF_CONFIG: empty_config()})
    entry.add_to_hass(hass)

    result = await hass.config_entries.options.async_init(entry.entry_id)
    assert result["type"] is FlowResultType.ABORT
    assert result["reason"] == "open_panel"


async def test_websocket_requires_admin(
    hass: HomeAssistant,
    hass_ws_client,
    hass_read_only_access_token: str,
    enable_custom_integrations: None,
) -> None:
    """Non-admin users cannot use the configurator websocket API."""
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="Irrigate",
        options={CONF_CONFIG: empty_config()},
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()

    client = await hass_ws_client(hass, access_token=hass_read_only_access_token)
    await client.send_json_auto_id({"type": "irrigate/config/get"})
    msg = await client.receive_json()
    assert msg["success"] is False
    assert msg["error"]["code"] == "unauthorized"


async def test_setup_persists_defaulted_fields(
    hass: HomeAssistant,
    enable_custom_integrations: None,
) -> None:
    """Stored configs are updated with fields defaulted during normalization."""
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="Irrigate",
        options={
            CONF_CONFIG: {
                "zones": [
                    {
                        "id": "z1",
                        "entity_id": "switch.v1",
                        "emitters": [{"type": "drip", "flow_lpm": 2}],
                    }
                ]
            }
        },
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()

    saved = entry.options[CONF_CONFIG]
    assert saved["zones"][0]["emitters"][0]["position"] == [0.0, 0.0]
    assert entry.runtime_data.config == saved
    assert entry.runtime_data.invalid_config_error is None


async def test_invalid_stored_config_surfaces_warning(
    hass: HomeAssistant,
    hass_ws_client,
    enable_custom_integrations: None,
) -> None:
    """Invalid stored config preserves options and warns through the websocket API."""
    invalid_config = {"version": 2}
    entry = MockConfigEntry(
        domain=DOMAIN,
        title="Irrigate",
        options={CONF_CONFIG: invalid_config},
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()

    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "irrigate/config/get"})
    msg = await client.receive_json()
    assert msg["success"] is True
    assert msg["result"]["config"] == empty_config()
    assert len(msg["result"]["warnings"]) == 1
    assert msg["result"]["warnings"][0].startswith("Stored configuration is invalid")
    assert "version" in msg["result"]["warnings"][0]
    assert entry.options[CONF_CONFIG] == invalid_config

    await client.send_json_auto_id(
        {"type": "irrigate/config/save", "config": empty_config()}
    )
    msg = await client.receive_json()
    assert msg["success"] is True
    assert msg["result"]["warnings"] == []
    assert entry.runtime_data.invalid_config_error is None
