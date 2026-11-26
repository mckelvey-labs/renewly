import type { Schedule } from "./types";

export function todayString(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  if (!y || !m || !d) return false;
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function parseIso(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function formatIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function daysBetween(fromIso: string, toIso: string): number {
  const a = parseIso(fromIso);
  const b = parseIso(toIso);
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / 86_400_000);
}

export function addDays(iso: string, days: number): string {
  const dt = parseIso(iso);
  dt.setDate(dt.getDate() + days);
  return formatIso(dt);
}

/** Adds calendar months, keeping the original day when the target month has it. */
export function addMonths(iso: string, months: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const target = new Date(y, m - 1 + months, 1);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return formatIso(new Date(target.getFullYear(), target.getMonth(), Math.min(d, last)));
}

function rollByDays(iso: string, today: string, periodDays: number): { date: string; steps: number } {
  const period = Math.max(1, periodDays);
  const diff = daysBetween(iso, today);
  if (diff <= 0) return { date: iso, steps: 0 };
  const steps = Math.ceil(diff / period);
  return { date: addDays(iso, steps * period), steps };
}

function rollByMonths(iso: string, today: string, monthStep: number): { date: string; steps: number } {
  const step = Math.max(1, monthStep);
  let steps = 0;
  let date = iso;
  while (date < today && steps < 480) {
    steps += 1;
    const next = addMonths(iso, step * steps);
    if (next <= date) break;
    date = next;
  }
  return { date, steps };
}

export function rollForward(
  iso: string,
  schedule: Schedule,
  today: string,
): { date: string; steps: number } {
  if (!isIsoDate(iso) || !isIsoDate(today) || iso >= today) return { date: iso, steps: 0 };
  const every = Math.max(1, Math.floor(schedule.customEvery) || 1);
  if (schedule.cycle === "weekly") return rollByDays(iso, today, 7);
  if (schedule.cycle === "monthly") return rollByMonths(iso, today, 1);
  if (schedule.cycle === "yearly") return rollByMonths(iso, today, 12);
  switch (schedule.customUnit) {
    case "day":
      return rollByDays(iso, today, every);
    case "week":
      return rollByDays(iso, today, every * 7);
    case "month":
      return rollByMonths(iso, today, every);
    case "year":
      return rollByMonths(iso, today, every * 12);
  }
}
