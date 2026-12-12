const APP_MODE_PARAM = "__xraymcsm_app";
const PREVIOUS_APP_MODE_PARAM = "__xraymc_app";
const LEGACY_APP_MODE_PARAM = "__mcsmanager_app";

declare global {
  interface Window {
    __XRAYMCSM_IS_APP__?: boolean;
    __XRAYMC_IS_APP__?: boolean;
    __MCSMANAGER_IS_APP__?: boolean;
  }
}

/**
 * Whether the page runs inside the XRayMCSM Desktop app instead of a plain browser.
 * Legacy desktop shells still inject the old query/global markers, so both remain accepted.
 */
export function isAppMode(): boolean {
  if (typeof window === "undefined") return false;
  if (window.__XRAYMCSM_IS_APP__ || window.__XRAYMC_IS_APP__ || window.__MCSMANAGER_IS_APP__) {
    window.__XRAYMCSM_IS_APP__ = true;
    window.__XRAYMC_IS_APP__ = true;
    window.__MCSMANAGER_IS_APP__ = true;
    return true;
  }
  const query = new URLSearchParams(window.location.search);
  const marker = query.get(APP_MODE_PARAM) ?? query.get(PREVIOUS_APP_MODE_PARAM) ?? query.get(LEGACY_APP_MODE_PARAM);
  if (marker === "1") {
    window.__XRAYMCSM_IS_APP__ = true;
    window.__XRAYMC_IS_APP__ = true;
    window.__MCSMANAGER_IS_APP__ = true;
    return true;
  }
  return false;
}
