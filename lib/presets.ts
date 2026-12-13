import type { Category, Cycle, CustomUnit } from "./types";

export interface Preset {
  id: string;
  name: string;
  category: Category;
  priceCents: number;
  cycle: Cycle;
  customEvery?: number;
  customUnit?: CustomUnit;
  cancelUrl: string;
}

export const CATEGORIES: { id: Category; label: string; swatch: string }[] = [
  { id: "streaming", label: "Streaming", swatch: "#0f766e" },
  { id: "music", label: "Music", swatch: "#0e7490" },
  { id: "shopping", label: "Shopping", swatch: "#1d4ed8" },
  { id: "ai", label: "AI", swatch: "#0f5f6b" },
  { id: "software", label: "Software", swatch: "#1e3a8a" },
  { id: "cloud", label: "Cloud", swatch: "#0369a1" },
  { id: "gaming", label: "Gaming", swatch: "#115e59" },
  { id: "fitness", label: "Fitness", swatch: "#047857" },
  { id: "news", label: "News", swatch: "#1e3a5f" },
  { id: "food", label: "Food", swatch: "#b45309" },
  { id: "wellness", label: "Wellness", swatch: "#0f766e" },
  { id: "other", label: "Other", swatch: "#3d5278" },
];

export function categoryMeta(id: Category) {
  return CATEGORIES.find((category) => category.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
}

const APPLE = "https://apps.apple.com/account/subscriptions";
const MICROSOFT = "https://account.microsoft.com/services";

export const PRESETS: Preset[] = [
  { id: "netflix", name: "Netflix", category: "streaming", priceCents: 1799, cycle: "monthly", cancelUrl: "https://www.netflix.com/cancelplan" },
  { id: "disney", name: "Disney+", category: "streaming", priceCents: 1599, cycle: "monthly", cancelUrl: "https://www.disneyplus.com/commerce/subscription" },
  { id: "hulu", name: "Hulu", category: "streaming", priceCents: 999, cycle: "monthly", cancelUrl: "https://secure.hulu.com/account" },
  { id: "max", name: "Max", category: "streaming", priceCents: 1699, cycle: "monthly", cancelUrl: "https://www.max.com/account" },
  { id: "peacock", name: "Peacock", category: "streaming", priceCents: 799, cycle: "monthly", cancelUrl: "https://www.peacocktv.com/account" },
  { id: "paramount", name: "Paramount+", category: "streaming", priceCents: 799, cycle: "monthly", cancelUrl: "https://www.paramountplus.com/account/" },
  { id: "apple-tv", name: "Apple TV+", category: "streaming", priceCents: 999, cycle: "monthly", cancelUrl: APPLE },
  { id: "youtube-tv", name: "YouTube TV", category: "streaming", priceCents: 8299, cycle: "monthly", cancelUrl: "https://tv.youtube.com/settings" },
  { id: "espn", name: "ESPN+", category: "streaming", priceCents: 1199, cycle: "monthly", cancelUrl: "https://www.espn.com/espnplus/" },
  { id: "crunchyroll", name: "Crunchyroll", category: "streaming", priceCents: 999, cycle: "monthly", cancelUrl: "https://www.crunchyroll.com/account/membership" },
  { id: "spotify", name: "Spotify", category: "music", priceCents: 1199, cycle: "monthly", cancelUrl: "https://www.spotify.com/account/subscription/" },
  { id: "apple-music", name: "Apple Music", category: "music", priceCents: 1099, cycle: "monthly", cancelUrl: APPLE },
  { id: "youtube-premium", name: "YouTube Premium", category: "music", priceCents: 1399, cycle: "monthly", cancelUrl: "https://www.youtube.com/paid_memberships" },
  { id: "amazon-music", name: "Amazon Music", category: "music", priceCents: 1099, cycle: "monthly", cancelUrl: "https://www.amazon.com/music/settings" },
  { id: "pandora", name: "Pandora", category: "music", priceCents: 1099, cycle: "monthly", cancelUrl: "https://www.pandora.com/account/subscription" },
  { id: "siriusxm", name: "SiriusXM", category: "music", priceCents: 1699, cycle: "monthly", cancelUrl: "https://care.siriusxm.com/" },
  { id: "amazon-prime", name: "Amazon Prime", category: "shopping", priceCents: 1499, cycle: "monthly", cancelUrl: "https://www.amazon.com/gp/primecentral" },
  { id: "walmart", name: "Walmart+", category: "shopping", priceCents: 1295, cycle: "monthly", cancelUrl: "https://www.walmart.com/plus" },
  { id: "instacart", name: "Instacart+", category: "shopping", priceCents: 999, cycle: "monthly", cancelUrl: "https://www.instacart.com/store/account/instacart-plus" },
  { id: "doordash", name: "DashPass", category: "shopping", priceCents: 999, cycle: "monthly", cancelUrl: "https://www.doordash.com/dashpass" },
  { id: "uber-one", name: "Uber One", category: "shopping", priceCents: 999, cycle: "monthly", cancelUrl: "https://account.uber.com/" },
  { id: "costco", name: "Costco", category: "shopping", priceCents: 6500, cycle: "yearly", cancelUrl: "https://www.costco.com/AccountInformationView" },
  { id: "chatgpt", name: "ChatGPT", category: "ai", priceCents: 2000, cycle: "monthly", cancelUrl: "https://chatgpt.com/#settings" },
  { id: "claude", name: "Claude", category: "ai", priceCents: 2000, cycle: "monthly", cancelUrl: "https://claude.ai/settings/billing" },
  { id: "gemini", name: "Gemini Advanced", category: "ai", priceCents: 1999, cycle: "monthly", cancelUrl: "https://one.google.com/settings" },
  { id: "perplexity", name: "Perplexity", category: "ai", priceCents: 2000, cycle: "monthly", cancelUrl: "https://www.perplexity.ai/settings" },
  { id: "grammarly", name: "Grammarly", category: "ai", priceCents: 1200, cycle: "monthly", cancelUrl: "https://account.grammarly.com/subscription" },
  { id: "adobe", name: "Adobe", category: "software", priceCents: 5999, cycle: "monthly", cancelUrl: "https://account.adobe.com/plans" },
  { id: "canva", name: "Canva", category: "software", priceCents: 1500, cycle: "monthly", cancelUrl: "https://www.canva.com/settings/billing" },
  { id: "microsoft-365", name: "Microsoft 365", category: "software", priceCents: 999, cycle: "monthly", cancelUrl: MICROSOFT },
  { id: "notion", name: "Notion", category: "software", priceCents: 1200, cycle: "monthly", cancelUrl: "https://www.notion.so/profile" },
  { id: "zoom", name: "Zoom", category: "software", priceCents: 1599, cycle: "monthly", cancelUrl: "https://zoom.us/billing" },
  { id: "1password", name: "1Password", category: "software", priceCents: 299, cycle: "monthly", cancelUrl: "https://my.1password.com/billing" },
  { id: "nordvpn", name: "NordVPN", category: "software", priceCents: 1299, cycle: "monthly", cancelUrl: "https://my.nordaccount.com/" },
  { id: "icloud", name: "iCloud+", category: "cloud", priceCents: 299, cycle: "monthly", cancelUrl: APPLE },
  { id: "apple-one", name: "Apple One", category: "cloud", priceCents: 1995, cycle: "monthly", cancelUrl: APPLE },
  { id: "google-one", name: "Google One", category: "cloud", priceCents: 299, cycle: "monthly", cancelUrl: "https://one.google.com/settings" },
  { id: "dropbox", name: "Dropbox", category: "cloud", priceCents: 1199, cycle: "monthly", cancelUrl: "https://www.dropbox.com/account/plan" },
  { id: "xbox", name: "Xbox Game Pass", category: "gaming", priceCents: 1999, cycle: "monthly", cancelUrl: MICROSOFT },
  { id: "playstation", name: "PlayStation Plus", category: "gaming", priceCents: 1499, cycle: "monthly", cancelUrl: "https://www.playstation.com/acct/subscriptions" },
  { id: "nintendo", name: "Nintendo Switch Online", category: "gaming", priceCents: 1999, cycle: "yearly", cancelUrl: "https://ec.nintendo.com/my/membership" },
  { id: "discord", name: "Discord Nitro", category: "gaming", priceCents: 999, cycle: "monthly", cancelUrl: "https://discord.com/settings/premium" },
  { id: "gym", name: "Gym", category: "fitness", priceCents: 3999, cycle: "monthly", cancelUrl: "" },
  { id: "peloton", name: "Peloton", category: "fitness", priceCents: 1499, cycle: "monthly", cancelUrl: "https://account.onepeloton.com/mymembership" },
  { id: "classpass", name: "ClassPass", category: "fitness", priceCents: 4900, cycle: "monthly", cancelUrl: "https://classpass.com/settings/membership" },
  { id: "strava", name: "Strava", category: "fitness", priceCents: 1199, cycle: "monthly", cancelUrl: "https://www.strava.com/settings/subscription" },
  { id: "apple-fitness", name: "Apple Fitness+", category: "fitness", priceCents: 999, cycle: "monthly", cancelUrl: APPLE },
  { id: "nyt", name: "New York Times", category: "news", priceCents: 1700, cycle: "monthly", cancelUrl: "https://www.nytimes.com/account/subscription" },
  { id: "wsj", name: "Wall Street Journal", category: "news", priceCents: 1200, cycle: "monthly", cancelUrl: "https://customercenter.wsj.com/" },
  { id: "wapo", name: "Washington Post", category: "news", priceCents: 1000, cycle: "monthly", cancelUrl: "https://www.washingtonpost.com/my-post/account" },
  { id: "newyorker", name: "The New Yorker", category: "news", priceCents: 900, cycle: "monthly", cancelUrl: "https://www.newyorker.com/account" },
  { id: "hellofresh", name: "HelloFresh", category: "food", priceCents: 6999, cycle: "weekly", cancelUrl: "https://www.hellofresh.com/settings/plan" },
  { id: "headspace", name: "Headspace", category: "wellness", priceCents: 1299, cycle: "monthly", cancelUrl: "https://www.headspace.com/settings" },
  { id: "calm", name: "Calm", category: "wellness", priceCents: 1499, cycle: "monthly", cancelUrl: "https://www.calm.com/account" },
  { id: "audible", name: "Audible", category: "other", priceCents: 1495, cycle: "monthly", cancelUrl: "https://www.audible.com/account/membership" },
  { id: "kindle", name: "Kindle Unlimited", category: "other", priceCents: 1199, cycle: "monthly", cancelUrl: "https://www.amazon.com/kindle-dbs/hz/signup" },
  { id: "duolingo", name: "Duolingo", category: "other", priceCents: 699, cycle: "monthly", cancelUrl: "https://www.duolingo.com/settings/super" },
  { id: "linkedin", name: "LinkedIn Premium", category: "other", priceCents: 2999, cycle: "monthly", cancelUrl: "https://www.linkedin.com/psettings/premium-subscription" },
  { id: "x-premium", name: "X Premium", category: "other", priceCents: 800, cycle: "monthly", cancelUrl: "https://x.com/settings/premium" },
  { id: "masterclass", name: "MasterClass", category: "other", priceCents: 1000, cycle: "monthly", cancelUrl: "https://www.masterclass.com/settings" },
];

export function presetById(id: string | null | undefined): Preset | undefined {
  if (!id) return undefined;
  return PRESETS.find((preset) => preset.id === id);
}
