import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { Monogram } from "@/components/monogram";
import { daysBetween } from "@/lib/dates";
import { cycleLabel, cycleSuffix, formatMoney, formatPretty, relativeDay } from "@/lib/format";
import { categoryMeta } from "@/lib/presets";
import type { CurrencyCode, Subscription } from "@/lib/types";
import { HIGHLIGHT_DAYS } from "@/lib/types";
import { cn } from "@/lib/utils";

export function SubCard({ sub, today, currency }: { sub: Subscription; today: string; currency: CurrencyCode }) {
  const renewalDays = daysBetween(today, sub.nextRenewal);
  const trialDays = sub.trialEnds ? daysBetween(today, sub.trialEnds) : null;
  const highlighted =
    (renewalDays >= 0 && renewalDays <= HIGHLIGHT_DAYS) ||
    (trialDays !== null && trialDays >= 0 && trialDays <= HIGHLIGHT_DAYS);
  const price = formatMoney(sub.priceCents, currency);

  return (
    <article
      data-testid="sub-card"
      data-name={sub.name}
      className={cn(
        "rounded-3xl bg-card p-4 shadow-card ring-1 ring-border",
        highlighted && "bg-[#e7faf6] ring-2 ring-[#22d3c7] dark:bg-[#102e2c]",
      )}
    >
      <Link href={`/subscription?id=${sub.id}`} className="flex items-start gap-3 rounded-2xl">
        <Monogram name={sub.name} category={sub.category} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-3">
            <span className="truncate text-base font-extrabold">{sub.name}</span>
            <span className="tabular shrink-0 text-base font-extrabold">
              {price}
              <span className="text-xs font-bold text-muted-foreground">{cycleSuffix(sub)}</span>
            </span>
          </span>
          <span className="mt-0.5 block text-sm text-muted-foreground">
            {categoryMeta(sub.category).label} · {cycleLabel(sub)}
          </span>
          <span className="mt-2 flex flex-wrap items-center gap-2">
            {highlighted && renewalDays >= 0 ? (
              <span className="inline-flex h-7 items-center rounded-full bg-[#22d3c7] px-2.5 text-xs font-extrabold text-[#0b1f4d]">
                {relativeDay(sub.nextRenewal, today)}
              </span>
            ) : null}
            <span className="text-sm font-semibold">Renews {formatPretty(sub.nextRenewal, today)}</span>
          </span>
          {trialDays !== null && trialDays >= 0 ? (
            <span className="mt-1 block text-sm font-bold text-[#0e7490] dark:text-[#67f0e6]">
              Trial ends {relativeDay(sub.trialEnds!, today).toLowerCase()}
            </span>
          ) : null}
        </span>
      </Link>
      <div className="mt-3">
        {sub.cancelUrl ? (
          <a
            href={sub.cancelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-[#22d3c7] bg-background text-base font-extrabold"
          >
            Cancel
            <ExternalLink className="size-4" aria-hidden />
            <span className="sr-only"> {sub.name} on their site</span>
          </a>
        ) : (
          <Link
            href={`/subscription?id=${sub.id}&edit=1`}
            className="flex h-12 items-center justify-center rounded-2xl border border-border text-base font-extrabold"
          >
            Add cancel link
          </Link>
        )}
      </div>
    </article>
  );
}
