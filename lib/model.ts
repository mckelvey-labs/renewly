import { daysBetween, rollForward, todayString } from "./dates";
import { formatMoney, formatPretty, relativeDay, renewsPhrase } from "./format";
import { monthlyCents, yearlyCents } from "./money";
import type { CurrencyCode, Subscription } from "./types";
import { HIGHLIGHT_DAYS } from "./types";

export function activeMonthlyCents(subs: Subscription[]): number {
  const sum = subs
    .filter((sub) => sub.status === "active")
    .reduce((acc, sub) => acc + monthlyCents(sub.priceCents, sub), 0);
  return Math.round(sum);
}

export function activeYearlyCents(subs: Subscription[]): number {
  const sum = subs
    .filter((sub) => sub.status === "active")
    .reduce((acc, sub) => acc + yearlyCents(sub.priceCents, sub), 0);
  return Math.round(sum);
}

export function savedYearlyCents(subs: Subscription[]): number {
  const sum = subs
    .filter((sub) => sub.status === "canceled")
    .reduce((acc, sub) => acc + yearlyCents(sub.priceCents, sub), 0);
  return Math.round(sum);
}

export function renewalOffset(sub: Subscription, today: string): number | null {
  if (sub.status !== "active") return null;
  return daysBetween(today, sub.nextRenewal);
}

export function trialOffset(sub: Subscription, today: string): number | null {
  if (sub.status !== "active" || !sub.trialEnds) return null;
  return daysBetween(today, sub.trialEnds);
}

export function isHighlighted(sub: Subscription, today: string): boolean {
  const renewal = renewalOffset(sub, today);
  const trial = trialOffset(sub, today);
  return (
    (renewal !== null && renewal >= 0 && renewal <= HIGHLIGHT_DAYS) ||
    (trial !== null && trial >= 0 && trial <= HIGHLIGHT_DAYS)
  );
}

export function needsWarning(
  sub: Subscription,
  today: string,
  leadDays: number,
): { renewal: boolean; trial: boolean } {
  const renewal = renewalOffset(sub, today);
  const trial = trialOffset(sub, today);
  return {
    renewal: renewal !== null && renewal >= 0 && renewal <= leadDays,
    trial: trial !== null && trial >= 0 && trial <= leadDays,
  };
}

function urgencyKey(sub: Subscription, today: string): number {
  const dates = [daysBetween(today, sub.nextRenewal)];
  if (sub.trialEnds) dates.push(daysBetween(today, sub.trialEnds));
  const upcoming = dates.filter((n) => n >= 0);
  if (!upcoming.length) return 9_999;
  return Math.min(...upcoming);
}

export function groupActive(subs: Subscription[], today: string) {
  const active = subs.filter((sub) => sub.status === "active");
  const soon: Subscription[] = [];
  const later: Subscription[] = [];
  for (const sub of active) {
    if (isHighlighted(sub, today)) soon.push(sub);
    else later.push(sub);
  }
  const byName = (a: Subscription, b: Subscription) => a.name.localeCompare(b.name);
  soon.sort((a, b) => urgencyKey(a, today) - urgencyKey(b, today) || byName(a, b));
  later.sort((a, b) => a.nextRenewal.localeCompare(b.nextRenewal) || byName(a, b));
  const canceled = subs
    .filter((sub) => sub.status === "canceled")
    .sort((a, b) => (b.canceledAt ?? "").localeCompare(a.canceledAt ?? "") || byName(a, b));
  return { active, soon, later, canceled };
}

export interface BannerItem {
  id: string;
  subId: string;
  title: string;
  detail: string;
  sort: number;
}

export function bannerItems(subs: Subscription[], today: string, leadDays: number, currency: CurrencyCode): BannerItem[] {
  const items: BannerItem[] = [];
  for (const sub of subs) {
    const warning = needsWarning(sub, today, leadDays);
    const price = formatMoney(sub.priceCents, currency);
    if (warning.renewal && warning.trial && sub.trialEnds === sub.nextRenewal) {
      items.push({
        id: `${sub.id}:renewal:${sub.nextRenewal}`,
        subId: sub.id,
        title: `${sub.name} trial ends ${relativeDay(sub.nextRenewal, today).toLowerCase()}`,
        detail: `First charge ${price}`,
        sort: daysBetween(today, sub.nextRenewal),
      });
      continue;
    }
    if (warning.renewal) {
      items.push({
        id: `${sub.id}:renewal:${sub.nextRenewal}`,
        subId: sub.id,
        title: `${sub.name} ${renewsPhrase(sub.nextRenewal, today)}`,
        detail: price,
        sort: daysBetween(today, sub.nextRenewal),
      });
    }
    if (warning.trial && sub.trialEnds) {
      items.push({
        id: `${sub.id}:trial:${sub.trialEnds}`,
        subId: sub.id,
        title: `${sub.name} trial ends ${relativeDay(sub.trialEnds, today).toLowerCase()}`,
        detail: "Decide before it turns into a charge",
        sort: daysBetween(today, sub.trialEnds),
      });
    }
  }
  return items.sort((a, b) => a.sort - b.sort || a.title.localeCompare(b.title));
}

export interface PlannedNotice {
  key: string;
  title: string;
  body: string;
  tag: string;
}

export function planNotices(
  subs: Subscription[],
  leadDays: number,
  notifiedKeys: string[],
  today: string,
  currency: CurrencyCode,
): { notices: PlannedNotice[]; keys: string[] } {
  const seen = new Set(notifiedKeys);
  const notices: PlannedNotice[] = [];
  for (const item of bannerItems(subs, today, leadDays, currency)) {
    if (seen.has(item.id)) continue;
    const sub = subs.find((entry) => entry.id === item.subId);
    if (!sub) continue;
    notices.push({
      key: item.id,
      tag: item.id,
      title: item.title,
      body: `${item.detail}. Open Renewly if you want to cancel before it charges.`,
    });
  }
  const keys = [...notifiedKeys, ...notices.map((notice) => notice.key)].slice(-200);
  return { notices, keys };
}

export function rollSubscriptions(subs: Subscription[], today = todayString()) {
  const changes: { name: string; to: string }[] = [];
  const next = subs.map((sub) => {
    if (sub.status !== "active") return sub;
    const rolled = rollForward(sub.nextRenewal, sub, today);
    if (rolled.steps === 0 || rolled.date === sub.nextRenewal) return sub;
    changes.push({ name: sub.name, to: formatPretty(rolled.date, today) });
    return { ...sub, nextRenewal: rolled.date, updatedAt: new Date().toISOString() };
  });
  return { subs: next, changes };
}

export function countWithin7(subs: Subscription[], today: string) {
  let charges = 0;
  let trials = 0;
  for (const sub of subs) {
    const renewal = renewalOffset(sub, today);
    const trial = trialOffset(sub, today);
    if (renewal !== null && renewal >= 0 && renewal <= HIGHLIGHT_DAYS) charges += 1;
    if (trial !== null && trial >= 0 && trial <= HIGHLIGHT_DAYS) trials += 1;
  }
  return { charges, trials };
}
