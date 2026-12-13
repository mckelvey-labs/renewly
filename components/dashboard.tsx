"use client";

import Image from "next/image";
import Link from "next/link";
import { useToday } from "@/components/use-today";
import { formatMoney } from "@/lib/format";
import { activeMonthlyCents, activeYearlyCents, bannerItems, countWithin7, groupActive, savedYearlyCents } from "@/lib/model";
import { dismissInstall, InstallHelp, useInstallVisible } from "@/components/install";
import { SubCard } from "@/components/sub-card";
import { useStore } from "@/components/store";

export function Dashboard() {
  const { ready, subs, settings } = useStore();
  const today = useToday();
  const showInstall = useInstallVisible();

  if (!ready || !today) {
    return (
      <div className="animate-pulse px-4 pt-6" aria-hidden>
        <div className="h-4 w-24 rounded-full bg-muted" />
        <div className="mt-4 h-14 w-48 rounded-2xl bg-muted" />
        <div className="mt-8 space-y-3">
          <div className="h-32 rounded-3xl bg-muted" />
          <div className="h-32 rounded-3xl bg-muted" />
        </div>
      </div>
    );
  }

  const { soon, later, active } = groupActive(subs, today);
  const monthly = activeMonthlyCents(subs);
  const yearly = activeYearlyCents(subs);
  const saved = savedYearlyCents(subs);
  const warnings = bannerItems(subs, today, settings.leadDays, settings.currency);
  const counts = countWithin7(subs, today);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  if (active.length === 0) {
    return (
      <div className="px-4 pt-8" data-testid="empty-state">
        <Image src="/icons/icon-192.png" alt="" width={72} height={72} className="size-[4.5rem]" priority />
        <h2 className="mt-4 text-2xl font-extrabold tracking-tight">Nothing on the list yet</h2>
        <p className="mt-2 text-base leading-relaxed text-muted-foreground">
          Never get charged for something you forgot again. Add a subscription and Renewly will remind you before it renews.
        </p>
        <Link href="/add" className="btn-brand mt-6 flex h-12 w-full items-center justify-center rounded-2xl text-base">
          Add a subscription
        </Link>
        {saved > 0 ? (
          <Link href="/saved" className="mt-4 block text-base font-extrabold text-[#0e7490] underline-offset-4 hover:underline">
            {formatMoney(saved, settings.currency)} a year saved
          </Link>
        ) : null}
      </div>
    );
  }

  return (
    <div className="px-4 pt-5">
      <p className="text-sm font-bold text-muted-foreground">{greeting}</p>
      <p className="mt-4 text-sm font-extrabold tracking-wide text-muted-foreground uppercase">Per month</p>
      <p data-testid="monthly-total" className="brand-text tabular text-5xl leading-none font-extrabold">
        {formatMoney(monthly, settings.currency)}
      </p>
      <p data-testid="yearly-total" className="tabular mt-3 text-lg font-extrabold">
        {formatMoney(yearly, settings.currency)}{" "}
        <span className="text-sm font-semibold text-muted-foreground">a year</span>
      </p>
      <p className="mt-2 text-sm font-semibold text-muted-foreground">
        {active.length === 1 ? "1 subscription" : `${active.length} subscriptions`}
        {counts.charges > 0
          ? ` · ${counts.charges} ${counts.charges === 1 ? "charge" : "charges"} in the next 7 days`
          : " · nothing due in the next 7 days"}
        {counts.trials > 0 ? ` · ${counts.trials} ${counts.trials === 1 ? "trial" : "trials"} ending soon` : ""}
      </p>
      {saved > 0 ? (
        <Link
          href="/saved"
          data-testid="saved-total"
          className="mt-3 inline-flex h-10 items-center rounded-full bg-[#e5f8ef] px-3 text-sm font-extrabold text-[#0b6b45] dark:bg-[#123528] dark:text-[#8dffb4]"
        >
          {formatMoney(saved, settings.currency)}/year saved
        </Link>
      ) : null}

      {warnings.length > 0 ? (
        <section
          data-testid="renewal-banner"
          role="status"
          aria-live="polite"
          className="mt-5 rounded-3xl bg-[#fff6e8] p-4 text-[#0b1f4d] ring-1 ring-[#f0d7a8] dark:bg-[#3a2c14] dark:text-[#ffe8c2] dark:ring-[#6b5424]"
        >
          <h2 className="text-sm font-extrabold">Before they charge you</h2>
          <ul className="mt-2 space-y-1">
            {warnings.map((item) => (
              <li key={item.id}>
                <Link href={`/subscription?id=${item.subId}`} className="block rounded-2xl py-2">
                  <span className="block font-extrabold">{item.title}</span>
                  <span className="block text-sm opacity-80">{item.detail}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {soon.length > 0 ? (
        <Section title="Next 7 days">
          {soon.map((sub) => (
            <SubCard key={sub.id} sub={sub} today={today} currency={settings.currency} />
          ))}
        </Section>
      ) : null}
      {later.length > 0 ? (
        <Section title={soon.length > 0 ? "Later" : "Coming up"}>
          {later.map((sub) => (
            <SubCard key={sub.id} sub={sub} today={today} currency={settings.currency} />
          ))}
        </Section>
      ) : null}

      {showInstall ? (
        <div className="mt-6">
          <InstallHelp compact />
          <button
            type="button"
            className="mt-2 h-11 w-full text-sm font-bold text-muted-foreground"
            onClick={() => dismissInstall()}
          >
            Not now
          </button>
        </div>
      ) : null}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="mb-3 text-sm font-extrabold tracking-wide text-muted-foreground uppercase">{title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}
