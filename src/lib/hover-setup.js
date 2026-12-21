// Turning the hover save button on and off.
import { loadSettings, saveSettings } from './core.js';

const SCRIPT_ID = 'dexter-hover';
const LEGACY_IDS = ['atlas-grab-hover']; // registered by versions before the rename
const ORIGINS = { origins: ['<all_urls>'] };

async function registered() {
  const scripts = await chrome.scripting.getRegisteredContentScripts({ ids: [SCRIPT_ID] });
  return scripts.length > 0;
}

async function register() {
  if (await registered()) return;
  await chrome.scripting.registerContentScripts([
    {
      id: SCRIPT_ID,
      js: ['src/hover.js'],
      matches: ['<all_urls>'],
      runAt: 'document_idle',
      allFrames: false,
      persistAcrossSessions: true
    }
  ]);
}

async function unregister() {
  if (await registered()) await chrome.scripting.unregisterContentScripts({ ids: [SCRIPT_ID] });
}

/**
 * Switches the hover button on or off. Turning it on asks for site access
 * (it must run from a click so Chrome can show the prompt).
 * Returns the resulting state.
 */
export async function setHoverEnabled(on) {
  const settings = await loadSettings();
  if (on) {
    const granted = await chrome.permissions.request(ORIGINS);
    if (!granted) {
      await saveSettings({ ...settings, hoverButton: false });
      return false;
    }
    await register();
  } else {
    await unregister();
    // Give the site access back. Save as ZIP will simply ask again if needed.
    await chrome.permissions.remove(ORIGINS).catch(() => {});
  }
  await saveSettings({ ...settings, hoverButton: on });
  return on;
}

/** Makes the registration match the saved setting and current permissions. */
export async function syncHoverScript() {
  const legacy = await chrome.scripting.getRegisteredContentScripts({ ids: LEGACY_IDS });
  if (legacy.length) await chrome.scripting.unregisterContentScripts({ ids: legacy.map((s) => s.id) });
  const settings = await loadSettings();
  const hasAccess = await chrome.permissions.contains(ORIGINS);
  if (settings.hoverButton && hasAccess) {
    await register();
  } else {
    await unregister();
    if (settings.hoverButton && !hasAccess) await saveSettings({ ...settings, hoverButton: false });
  }
}
