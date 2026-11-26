import { sanitizeSettings, sanitizeSubscription } from "./backup";
import type { Settings, Subscription } from "./types";
import { DEFAULT_SETTINGS, SETTINGS_KEY, SUBS_KEY } from "./types";

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

export function loadSubscriptions(): Subscription[] {
  if (!canUseStorage()) return [];
  try {
    const raw = localStorage.getItem(SUBS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(sanitizeSubscription).filter((sub): sub is Subscription => sub !== null);
  } catch {
    return [];
  }
}

export function saveSubscriptions(subs: Subscription[]): boolean {
  if (!canUseStorage()) return false;
  try {
    localStorage.setItem(SUBS_KEY, JSON.stringify(subs));
    return true;
  } catch {
    return false;
  }
}

export function loadSettings(): Settings {
  if (!canUseStorage()) return { ...DEFAULT_SETTINGS, notifiedKeys: [] };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS, notifiedKeys: [] };
    return sanitizeSettings(JSON.parse(raw) as unknown);
  } catch {
    return { ...DEFAULT_SETTINGS, notifiedKeys: [] };
  }
}

export function saveSettings(settings: Settings): boolean {
  if (!canUseStorage()) return false;
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}
