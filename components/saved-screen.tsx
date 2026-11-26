"use client";

import Link from "next/link";
import { toast } from "sonner";
import { Monogram } from "@/components/monogram";
import { useStore } from "@/components/store";
import { formatMoney } from "@/lib/format";
import { savedYearlyCents } from "@/lib/model";
import { yearlyCents } from "@/lib/money";

export function SavedScreen() {
  const { ready, subs, settings, setStatus, remove } = useStore();
  const canceled = subs.filter((sub) => sub.status === "canceled");
  const saved = savedYearlyCents(subs);

  if (!ready) {
    return (
      <div className="animate-pulse px-4 pt-6" aria-hidden>
        <div className="h-10 w-36 rounded-2xl bg-muted" />
      </div>
    );
  }

  return (
    <div className="px-4 pt-5">
      <h1 className="text-2xl font-extrabold tracking-tight">Money saved</h1>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
        What these would cost over a year if they were still renewing. Mark one canceled only after the service confirms it.
      </p>
      {canceled.length === 0 ? (
        <p className="mt-8 text-base leading-relaxed">
          Nothing saved yet. When you cancel something, it lands here instead of in the trash.
        </p>
      ) : (
        <>
          <p data-testid="saved-total" className="brand-text tabular mt-5 text-5xl leading-none font-extrabold">
            {formatMoney(saved, settings.currency)}
          </p>
          <p className="mt-2 text-sm font-bold text-muted-foreground">a year, if they stay canceled</p>
          <ul className="mt-6 space-y-3">
            {canceled.map((sub) => (
              <li key={sub.id} className="rounded-3xl bg-card p-4 shadow-card ring-1 ring-border">
                <Link href={`/subscription?id=${sub.id}`} className="flex items-center gap-3">
                  <Monogram name={sub.name} category={sub.category} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-extrabold">{sub.name}</span>
                    <span className="tabular block text-sm font-semibold text-muted-foreground">
                      {formatMoney(Math.round(yearlyCents(sub.priceCents, sub)), settings.currency)} / year
                    </span>
                  </span>
                </Link>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    className="h-11 rounded-2xl bg-secondary text-sm font-extrabold"
                    onClick={() => {
                      setStatus(sub.id, "active");
                      toast.success(`${sub.name} is active again.`);
                    }}
                  >
                    Restore
                  </button>
                  <button
                    type="button"
                    className="h-11 rounded-2xl text-sm font-extrabold text-destructive"
                    onClick={() => {
                      remove(sub.id);
                      toast(`${sub.name} was removed.`);
                    }}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
