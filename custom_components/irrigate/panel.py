"""Panel and static frontend registration for Irrigate."""

import hashlib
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


def _panel_module_version() -> str:
    """Return a cache-busting version for the built panel bundle."""
    digest = hashlib.sha256((WWW_DIR / PANEL_MODULE).read_bytes()).hexdigest()
    return f"{VERSION}-{digest[:12]}"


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
    module_version = await hass.async_add_executor_job(_panel_module_version)
    await panel_custom.async_register_panel(
        hass=hass,
        frontend_url_path=PANEL_URL_PATH,
        config_panel_domain=DOMAIN,
        webcomponent_name=PANEL_ELEMENT,
        module_url=f"{STATIC_URL_BASE}/{PANEL_MODULE}?v={module_version}",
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
