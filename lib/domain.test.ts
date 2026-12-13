import { describe, expect, it } from "vitest";
import { parseBackup, sanitizeSubscription } from "./backup";
import { addMonths, rollForward } from "./dates";
import { centsFromInput, validateDraft, emptyDraft } from "./form";
import { safeHttpUrl } from "./format";
import { activeMonthlyCents, activeYearlyCents, bannerItems, isHighlighted, planNotices, savedYearlyCents } from "./model";
import { monthlyCents, yearlyCents } from "./money";
import type { Subscription } from "./types";

function sub(overrides: Partial<Subscription> = {}): Subscription {
  return {
    id: "sub-1",
    name: "Netflix",
    priceCents: 1500,
    cycle: "monthly",
    customEvery: 1,
    customUnit: "month",
    nextRenewal: "2026-12-01",
    category: "streaming",
    notes: "",
    trialEnds: null,
    cancelUrl: "https://www.netflix.com/cancelplan",
    status: "active",
    canceledAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    presetId: "netflix",
    ...overrides,
  };
}

describe("money", () => {
  it("converts weekly, monthly, yearly, and custom prices", () => {
    expect(monthlyCents(1000, { cycle: "monthly", customEvery: 1, customUnit: "month" })).toBe(1000);
    expect(yearlyCents(1000, { cycle: "monthly", customEvery: 1, customUnit: "month" })).toBe(12000);
    expect(yearlyCents(1000, { cycle: "weekly", customEvery: 1, customUnit: "week" })).toBe(52000);
    expect(monthlyCents(12000, { cycle: "yearly", customEvery: 1, customUnit: "year" })).toBe(1000);
    expect(monthlyCents(3000, { cycle: "custom", customEvery: 3, customUnit: "month" })).toBe(1000);
    expect(yearlyCents(1000, { cycle: "custom", customEvery: 2, customUnit: "week" })).toBe(26000);
  });

  it("totals active spend and canceled savings separately", () => {
    const subs = [
      sub({ priceCents: 1000 }),
      sub({ id: "gym", name: "Gym", priceCents: 4000, cycle: "weekly" }),
      sub({ id: "old", name: "Hulu", priceCents: 1000, status: "canceled", canceledAt: "2026-11-01T00:00:00.000Z" }),
    ];
    expect(activeMonthlyCents(subs)).toBe(Math.round(1000 + (4000 * 52) / 12));
    expect(activeYearlyCents(subs)).toBe(1000 * 12 + 4000 * 52);
    expect(savedYearlyCents(subs)).toBe(12000);
  });
});

describe("dates", () => {
  it("keeps the original day of month when rolling past short months", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2026-01-31", 2)).toBe("2026-03-31");
    expect(addMonths("2024-02-29", 12)).toBe("2025-02-28");
    expect(addMonths("2024-02-29", 48)).toBe("2028-02-29");
  });

  it("rolls past dates forward and leaves today and the future alone", () => {
    expect(rollForward("2026-11-26", sub(), "2026-11-26")).toEqual({ date: "2026-11-26", steps: 0 });
    expect(rollForward("2026-12-01", sub(), "2026-11-26")).toEqual({ date: "2026-12-01", steps: 0 });
    expect(rollForward("2026-10-20", { cycle: "weekly", customEvery: 1, customUnit: "week" }, "2026-11-26")).toEqual({
      date: "2026-12-01",
      steps: 6,
    });
    expect(rollForward("2026-01-31", sub(), "2026-11-26").date).toBe("2026-11-30");
    expect(rollForward("2026-08-26", { cycle: "custom", customEvery: 3, customUnit: "month" }, "2026-11-26").date).toBe(
      "2026-11-26",
    );
  });
});

describe("warnings", () => {
  const today = "2026-11-26";

  it("highlights the next 7 days and trials even when the renewal is later", () => {
    expect(isHighlighted(sub({ nextRenewal: "2026-12-02" }), today)).toBe(true);
    expect(isHighlighted(sub({ nextRenewal: "2026-12-04" }), today)).toBe(false);
    expect(isHighlighted(sub({ nextRenewal: "2027-01-20", trialEnds: "2026-11-28" }), today)).toBe(true);
  });

  it("warns only inside the configured lead time", () => {
    const soon = sub({ nextRenewal: "2026-11-28" });
    const week = sub({ id: "week", nextRenewal: "2026-12-02" });
    expect(bannerItems([soon, week], today, 3, "USD").map((item) => item.subId)).toEqual(["sub-1"]);
    expect(bannerItems([soon, week], today, 7, "USD")).toHaveLength(2);
  });

  it("plans each notice once", () => {
    const first = planNotices([sub({ nextRenewal: "2026-11-28" })], 3, [], today, "USD");
    expect(first.notices).toHaveLength(1);
    expect(first.notices[0]?.title.toLowerCase()).toContain("netflix");
    const second = planNotices([sub({ nextRenewal: "2026-11-28" })], 3, first.keys, today, "USD");
    expect(second.notices).toHaveLength(0);
  });
});

describe("backup and form", () => {
  it("round-trips a backup and drops unsafe links", () => {
    const parsed = parseBackup({
      version: 1,
      app: "renewly",
      exportedAt: "2026-11-26T00:00:00.000Z",
      subscriptions: [sub({ cancelUrl: "javascript:alert(1)" })],
      settings: { leadDays: 5, currency: "EUR", notificationsEnabled: true, notifiedKeys: ["a"] },
      theme: "dark",
    });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.data.subscriptions[0]?.cancelUrl).toBe("");
    expect(parsed.data.settings.currency).toBe("EUR");
    expect(parsed.data.settings.leadDays).toBe(5);
    expect(parsed.data.theme).toBe("dark");
  });

  it("rejects files that are not Renewly backups", () => {
    expect(parseBackup({ app: "other", version: 1, subscriptions: [] }).ok).toBe(false);
    expect(parseBackup({ app: "renewly", version: 2, subscriptions: [] }).ok).toBe(false);
    expect(sanitizeSubscription({ name: "Nope" })).toBeNull();
  });

  it("validates the form before anything is saved", () => {
    expect(centsFromInput("15.49")).toBe(1549);
    expect(centsFromInput("0")).toBeNull();
    expect(safeHttpUrl("javascript:alert(1)")).toBeNull();
    expect(safeHttpUrl("https://www.netflix.com/cancelplan")).toContain("netflix.com");
    const bad = validateDraft({ ...emptyDraft(), name: "Netflix", price: "", nextRenewal: "2026-12-01" });
    expect(bad.value).toBeNull();
    expect(bad.errors.price).toBeTruthy();
    const good = validateDraft({
      ...emptyDraft(),
      name: "Netflix",
      price: "15.49",
      nextRenewal: "2026-12-01",
      cancelUrl: "https://www.netflix.com/cancelplan",
      category: "streaming",
    });
    expect(good.errors).toEqual({});
    expect(good.value?.priceCents).toBe(1549);
  });
});
