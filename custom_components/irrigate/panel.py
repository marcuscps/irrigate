"""Panel and static frontend registration for Irrigate."""

from pathlib import Path

from homeassistant.components import panel_custom
from homeassistant.components.frontend import async_remove_panel
from homeassistant.components.http import StaticPathConfig
from homeassistant.core import HomeAssistant

from .const import (
    DOMAIN,
    PANEL_ELEMENT,
    PANEL_ICON,
    PANEL_MODULE,
    PANEL_TITLE,
    PANEL_URL_PATH,
    STATIC_URL_BASE,
    VERSION,
)

WWW_DIR = Path(__file__).parent / "www"
DATA_PANEL_REGISTERED = f"{DOMAIN}_panel_registered"


async def async_register_panel(hass: HomeAssistant) -> None:
    """Register the static bundle and the Irrigate sidebar panel once."""
    if hass.data.get(DATA_PANEL_REGISTERED):
        return

    await hass.http.async_register_static_paths(
        [
            StaticPathConfig(
                STATIC_URL_BASE,
                str(WWW_DIR),
                cache_headers=False,
            )
        ]
    )
    await panel_custom.async_register_panel(
        hass=hass,
        frontend_url_path=PANEL_URL_PATH,
        config_panel_domain=DOMAIN,
        webcomponent_name=PANEL_ELEMENT,
        module_url=f"{STATIC_URL_BASE}/{PANEL_MODULE}?v={VERSION}",
        sidebar_title=PANEL_TITLE,
        sidebar_icon=PANEL_ICON,
        embed_iframe=False,
        require_admin=True,
    )
    hass.data[DATA_PANEL_REGISTERED] = True


def async_unregister_panel(hass: HomeAssistant) -> None:
    """Remove the panel from the sidebar."""
    if hass.data.pop(DATA_PANEL_REGISTERED, None):
        async_remove_panel(hass, PANEL_URL_PATH, warn_if_unknown=False)
