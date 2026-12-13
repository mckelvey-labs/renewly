export const CYCLES = ["weekly", "monthly", "yearly", "custom"] as const;
export type Cycle = (typeof CYCLES)[number];

export const CUSTOM_UNITS = ["day", "week", "month", "year"] as const;
export type CustomUnit = (typeof CUSTOM_UNITS)[number];

export const CATEGORY_IDS = [
  "streaming",
  "music",
  "shopping",
  "ai",
  "software",
  "cloud",
  "gaming",
  "fitness",
  "news",
  "food",
  "wellness",
  "other",
] as const;
export type Category = (typeof CATEGORY_IDS)[number];

export type SubStatus = "active" | "canceled";

export interface Subscription {
  id: string;
  name: string;
  priceCents: number;
  cycle: Cycle;
  customEvery: number;
  customUnit: CustomUnit;
  nextRenewal: string;
  category: Category;
  notes: string;
  trialEnds: string | null;
  cancelUrl: string;
  status: SubStatus;
  canceledAt: string | null;
  createdAt: string;
  updatedAt: string;
  presetId: string | null;
}

export interface SubInput {
  name: string;
  priceCents: number;
  cycle: Cycle;
  customEvery: number;
  customUnit: CustomUnit;
  nextRenewal: string;
  category: Category;
  notes: string;
  trialEnds: string | null;
  cancelUrl: string;
  presetId: string | null;
}

export const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD"] as const;
export type CurrencyCode = (typeof CURRENCIES)[number];

export const LEAD_OPTIONS = [1, 2, 3, 5, 7, 14] as const;
export type LeadDays = (typeof LEAD_OPTIONS)[number];

export interface Settings {
  leadDays: LeadDays;
  notificationsEnabled: boolean;
  notifiedKeys: string[];
  currency: CurrencyCode;
}

export const DEFAULT_SETTINGS: Settings = {
  leadDays: 3,
  notificationsEnabled: false,
  notifiedKeys: [],
  currency: "USD",
};

export const HIGHLIGHT_DAYS = 7;
export const SUBS_KEY = "renewly.subscriptions.v1";
export const SETTINGS_KEY = "renewly.settings.v1";
export const INSTALL_DISMISS_KEY = "renewly.installDismissed";

export interface Schedule {
  cycle: Cycle;
  customEvery: number;
  customUnit: CustomUnit;
}

export interface NotifySnapshot {
  leadDays: number;
  enabled: boolean;
  currency: CurrencyCode;
  notifiedKeys: string[];
  subs: Array<{
    id: string;
    name: string;
    priceCents: number;
    cycle: Cycle;
    customEvery: number;
    customUnit: CustomUnit;
    nextRenewal: string;
    trialEnds: string | null;
    status: SubStatus;
  }>;
}
