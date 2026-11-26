import { isIsoDate } from "./dates";
import { safeHttpUrl } from "./format";
import type { Settings, Subscription } from "./types";
import {
  CATEGORY_IDS,
  CURRENCIES,
  CUSTOM_UNITS,
  CYCLES,
  DEFAULT_SETTINGS,
  LEAD_OPTIONS,
} from "./types";

export interface BackupFile {
  version: 1;
  app: "renewly";
  exportedAt: string;
  subscriptions: Subscription[];
  settings: Settings;
  theme?: "light" | "dark" | "system";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function sanitizeSubscription(value: unknown): Subscription | null {
  if (!isRecord(value)) return null;
  const name = typeof value.name === "string" ? value.name.trim() : "";
  const priceCents = value.priceCents;
  const cycle = value.cycle;
  const customUnit = value.customUnit;
  const category = value.category;
  const status = value.status;
  const nextRenewal = value.nextRenewal;
  if (!name || name.length > 80) return null;
  if (typeof priceCents !== "number" || !Number.isInteger(priceCents) || priceCents <= 0 || priceCents > 10_000_000) return null;
  if (typeof cycle !== "string" || !CYCLES.includes(cycle as Subscription["cycle"])) return null;
  if (typeof customUnit !== "string" || !CUSTOM_UNITS.includes(customUnit as Subscription["customUnit"])) return null;
  if (typeof category !== "string" || !CATEGORY_IDS.includes(category as Subscription["category"])) return null;
  if (status !== "active" && status !== "canceled") return null;
  if (typeof nextRenewal !== "string" || !isIsoDate(nextRenewal)) return null;
  const id = typeof value.id === "string" && value.id.trim() ? value.id.trim().slice(0, 80) : crypto.randomUUID();
  const everyRaw = typeof value.customEvery === "number" ? Math.floor(value.customEvery) : 1;
  const customEvery = Math.min(365, Math.max(1, everyRaw || 1));
  const trial = typeof value.trialEnds === "string" && isIsoDate(value.trialEnds) ? value.trialEnds : null;
  const cancelRaw = typeof value.cancelUrl === "string" ? value.cancelUrl : "";
  const cancel = safeHttpUrl(cancelRaw);
  const notes = typeof value.notes === "string" ? value.notes.trim().slice(0, 500) : "";
  const now = new Date().toISOString();
  const createdAt = typeof value.createdAt === "string" ? value.createdAt : now;
  const updatedAt = typeof value.updatedAt === "string" ? value.updatedAt : now;
  const canceledAt = typeof value.canceledAt === "string" ? value.canceledAt : null;
  const presetId = typeof value.presetId === "string" ? value.presetId.slice(0, 80) : null;
  return {
    id,
    name,
    priceCents,
    cycle: cycle as Subscription["cycle"],
    customEvery,
    customUnit: customUnit as Subscription["customUnit"],
    nextRenewal,
    category: category as Subscription["category"],
    notes,
    trialEnds: trial,
    cancelUrl: cancel ?? "",
    status,
    canceledAt: status === "canceled" ? canceledAt : null,
    createdAt,
    updatedAt,
    presetId,
  };
}

export function sanitizeSettings(value: unknown): Settings {
  const record = isRecord(value) ? value : {};
  const lead = record.leadDays;
  const currency = record.currency;
  const keys = Array.isArray(record.notifiedKeys)
    ? record.notifiedKeys.filter((key): key is string => typeof key === "string").slice(-200)
    : [];
  return {
    leadDays: LEAD_OPTIONS.includes(lead as Settings["leadDays"]) ? (lead as Settings["leadDays"]) : DEFAULT_SETTINGS.leadDays,
    notificationsEnabled: record.notificationsEnabled === true,
    notifiedKeys: keys,
    currency: CURRENCIES.includes(currency as Settings["currency"]) ? (currency as Settings["currency"]) : DEFAULT_SETTINGS.currency,
  };
}

export function exportBackup(subscriptions: Subscription[], settings: Settings, theme?: BackupFile["theme"]): BackupFile {
  return {
    version: 1,
    app: "renewly",
    exportedAt: new Date().toISOString(),
    subscriptions,
    settings: {
      leadDays: settings.leadDays,
      notificationsEnabled: settings.notificationsEnabled,
      notifiedKeys: settings.notifiedKeys,
      currency: settings.currency,
    },
    theme,
  };
}

export function parseBackup(value: unknown): { ok: true; data: BackupFile; skipped: number } | { ok: false; error: string } {
  if (!isRecord(value)) return { ok: false, error: "That file isn't a Renewly backup." };
  if (value.app !== "renewly") return { ok: false, error: "That file isn't a Renewly backup." };
  if (value.version !== 1) return { ok: false, error: "This backup is from a newer Renewly. Update the app, then try again." };
  if (!Array.isArray(value.subscriptions)) return { ok: false, error: "That file isn't a Renewly backup." };
  if (value.subscriptions.length > 500) return { ok: false, error: "That backup has too many subscriptions." };
  const subscriptions = value.subscriptions.map(sanitizeSubscription).filter((sub): sub is Subscription => sub !== null);
  const skipped = value.subscriptions.length - subscriptions.length;
  const theme =
    value.theme === "light" || value.theme === "dark" || value.theme === "system" ? value.theme : undefined;
  return {
    ok: true,
    skipped,
    data: {
      version: 1,
      app: "renewly",
      exportedAt: typeof value.exportedAt === "string" ? value.exportedAt : new Date().toISOString(),
      subscriptions,
      settings: sanitizeSettings(value.settings),
      theme,
    },
  };
}
