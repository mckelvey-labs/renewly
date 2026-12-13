import { daysBetween, parseIso } from "./dates";
import type { CurrencyCode, Schedule } from "./types";

export function formatMoney(cents: number, currency: CurrencyCode): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(cents / 100);
}

export function currencySymbol(currency: CurrencyCode): string {
  const parts = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
  }).formatToParts(0);
  return parts.find((part) => part.type === "currency")?.value ?? "$";
}

export function formatPretty(iso: string, today?: string): string {
  const date = parseIso(iso);
  const sameYear = !today || parseIso(today).getFullYear() === date.getFullYear();
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: sameYear ? undefined : "numeric",
  }).format(date);
}

export function relativeDay(iso: string, today: string): string {
  const n = daysBetween(today, iso);
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  if (n > 1 && n < 7) return `In ${n} days`;
  if (n < 0 && n > -7) return `${Math.abs(n)} days ago`;
  return formatPretty(iso, today);
}

export function renewsPhrase(iso: string, today: string): string {
  const label = relativeDay(iso, today);
  if (label === "Today") return "renews today";
  if (label === "Tomorrow") return "renews tomorrow";
  if (label.startsWith("In ")) return `renews ${label.toLowerCase()}`;
  return `renews ${label}`;
}

export function cycleLabel(schedule: Schedule): string {
  if (schedule.cycle === "weekly") return "Weekly";
  if (schedule.cycle === "monthly") return "Monthly";
  if (schedule.cycle === "yearly") return "Yearly";
  const n = Math.max(1, Math.floor(schedule.customEvery) || 1);
  const unit =
    n === 1 ? schedule.customUnit : `${schedule.customUnit === "day" ? "day" : schedule.customUnit}s`;
  const plural =
    n === 1
      ? schedule.customUnit
      : schedule.customUnit === "day"
        ? "days"
        : `${schedule.customUnit}s`;
  return `Every ${n} ${n === 1 ? unit : plural}`;
}

export function cycleSuffix(schedule: Schedule): string {
  if (schedule.cycle === "weekly") return "/wk";
  if (schedule.cycle === "monthly") return "/mo";
  if (schedule.cycle === "yearly") return "/yr";
  return "";
}

export function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function safeHttpUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "";
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2);
}
