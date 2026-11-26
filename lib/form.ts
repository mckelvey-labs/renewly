import { isIsoDate } from "./dates";
import { centsToInput, safeHttpUrl } from "./format";
import type { Category, CustomUnit, Cycle, SubInput, Subscription } from "./types";
import { CATEGORY_IDS, CUSTOM_UNITS, CYCLES } from "./types";

export interface Draft {
  name: string;
  price: string;
  cycle: Cycle;
  customEvery: string;
  customUnit: CustomUnit;
  nextRenewal: string;
  category: Category;
  notes: string;
  trialEnabled: boolean;
  trialEnds: string;
  cancelUrl: string;
  presetId: string | null;
}

export type DraftErrors = Partial<Record<"name" | "price" | "nextRenewal" | "customEvery" | "trialEnds" | "cancelUrl", string>>;

export function emptyDraft(): Draft {
  return {
    name: "",
    price: "",
    cycle: "monthly",
    customEvery: "1",
    customUnit: "month",
    nextRenewal: "",
    category: "other",
    notes: "",
    trialEnabled: false,
    trialEnds: "",
    cancelUrl: "",
    presetId: null,
  };
}

export function draftFromSubscription(sub: Subscription): Draft {
  return {
    name: sub.name,
    price: centsToInput(sub.priceCents),
    cycle: sub.cycle,
    customEvery: String(sub.customEvery || 1),
    customUnit: sub.customUnit,
    nextRenewal: sub.nextRenewal,
    category: sub.category,
    notes: sub.notes,
    trialEnabled: Boolean(sub.trialEnds),
    trialEnds: sub.trialEnds ?? "",
    cancelUrl: sub.cancelUrl,
    presetId: sub.presetId,
  };
}

export function centsFromInput(value: string): number | null {
  const cleaned = value.replace(/[^0-9.]/g, "");
  if (!cleaned || cleaned === ".") return null;
  if ((cleaned.match(/\./g) ?? []).length > 1) return null;
  const amount = Number(cleaned);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000) return null;
  return Math.round(amount * 100);
}

export function validateDraft(draft: Draft): { errors: DraftErrors; value: SubInput | null } {
  const errors: DraftErrors = {};
  const name = draft.name.trim();
  if (!name) errors.name = "Give it a name so you can recognize the charge.";
  else if (name.length > 80) errors.name = "Keep the name under 80 characters.";

  const priceCents = centsFromInput(draft.price);
  if (priceCents === null) errors.price = "Enter the amount you actually pay, like 15.49.";

  if (!isIsoDate(draft.nextRenewal)) errors.nextRenewal = "Pick the next date this will charge you.";

  let customEvery = 1;
  if (draft.cycle === "custom") {
    customEvery = Number(draft.customEvery);
    if (!Number.isInteger(customEvery) || customEvery < 1 || customEvery > 365) {
      errors.customEvery = "Use a number from 1 to 365.";
    }
  }

  let trialEnds: string | null = null;
  if (draft.trialEnabled) {
    if (!isIsoDate(draft.trialEnds)) errors.trialEnds = "Pick the day the free trial ends.";
    else trialEnds = draft.trialEnds;
  }

  const cancel = safeHttpUrl(draft.cancelUrl);
  if (cancel === null) errors.cancelUrl = "Use a full link starting with https://, or leave it blank.";

  if (!CYCLES.includes(draft.cycle) || !CUSTOM_UNITS.includes(draft.customUnit) || !CATEGORY_IDS.includes(draft.category)) {
    errors.name = errors.name ?? "Something in this form is off. Check the fields and try again.";
  }

  if (Object.keys(errors).length || priceCents === null || cancel === null) {
    return { errors, value: null };
  }

  return {
    errors,
    value: {
      name,
      priceCents,
      cycle: draft.cycle,
      customEvery: draft.cycle === "custom" ? customEvery : 1,
      customUnit: draft.cycle === "custom" ? draft.customUnit : "month",
      nextRenewal: draft.nextRenewal,
      category: draft.category,
      notes: draft.notes.trim().slice(0, 500),
      trialEnds,
      cancelUrl: cancel,
      presetId: draft.presetId,
    },
  };
}
