"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Monogram } from "@/components/monogram";
import { useStore } from "@/components/store";
import { SubscriptionForm } from "@/components/sub-form";
import { todayString } from "@/lib/dates";
import { cycleLabel, formatMoney, formatPretty, hostnameOf, relativeDay } from "@/lib/format";
import { draftFromSubscription } from "@/lib/form";
import { yearlyCents } from "@/lib/money";
import { categoryMeta } from "@/lib/presets";
import type { SubInput } from "@/lib/types";

export function SubscriptionScreen() {
  const params = useSearchParams();
  const id = params.get("id");
  const startEditing = params.get("edit") === "1";
  const router = useRouter();
  const { ready, subs, settings, update, remove, setStatus } = useStore();
  const [editing, setEditing] = useState(startEditing);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const sub = subs.find((item) => item.id === id);
  const today = todayString();

  if (!ready) {
    return (
      <div className="animate-pulse px-4 pt-6" aria-hidden>
        <div className="h-8 w-40 rounded-full bg-muted" />
        <div className="mt-4 h-24 rounded-3xl bg-muted" />
      </div>
    );
  }

  if (!sub) {
    return (
      <div className="px-4 pt-8">
        <h1 className="text-2xl font-extrabold">That one is not on this phone</h1>
        <p className="mt-2 text-muted-foreground">It may have been deleted, or this backup does not include it.</p>
        <Link href="/" className="btn-brand mt-6 flex h-12 items-center justify-center rounded-2xl text-base">
          Back home
        </Link>
      </div>
    );
  }

  function onSave(value: SubInput) {
    const result = update(sub!.id, value);
    if (result.rolledTo) toast(`That date already passed, so the next charge is ${formatPretty(result.rolledTo)}.`);
    else toast.success("Saved.");
    setEditing(false);
  }

  if (editing) {
    return (
      <div className="px-4 pt-5">
        <h1 className="mb-4 text-2xl font-extrabold tracking-tight">Edit {sub.name}</h1>
        <SubscriptionForm
          key={`${sub.id}-${sub.updatedAt}`}
          initial={draftFromSubscription(sub)}
          currency={settings.currency}
          submitLabel="Save changes"
          priceHint="The amount that actually leaves your account."
          onSave={onSave}
          onCancel={() => setEditing(false)}
        />
      </div>
    );
  }

  const yearly = formatMoney(Math.round(yearlyCents(sub.priceCents, sub)), settings.currency);
  const active = sub.status === "active";

  return (
    <div className="px-4 pt-5">
      <div className="flex items-center gap-3">
        <Monogram name={sub.name} category={sub.category} size="lg" />
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-extrabold tracking-tight">{sub.name}</h1>
          <p className="text-sm font-semibold text-muted-foreground">{categoryMeta(sub.category).label}</p>
        </div>
      </div>
      <p className="tabular mt-5 text-4xl font-extrabold">
        {formatMoney(sub.priceCents, settings.currency)}
        <span className="ml-2 text-base font-bold text-muted-foreground">{cycleLabel(sub)}</span>
      </p>
      <p className="mt-1 text-sm font-semibold text-muted-foreground">{yearly} a year</p>

      <dl className="mt-5 space-y-3 rounded-3xl bg-card p-4 shadow-card ring-1 ring-border">
        <Row label={active ? "Next charge" : "Was renewing"} value={`${formatPretty(sub.nextRenewal, today)} · ${relativeDay(sub.nextRenewal, today)}`} />
        {sub.trialEnds ? <Row label="Trial ends" value={formatPretty(sub.trialEnds, today)} /> : null}
        {sub.notes ? <Row label="Note" value={sub.notes} /> : null}
        {sub.cancelUrl ? <Row label="Cancel page" value={hostnameOf(sub.cancelUrl)} /> : null}
        {!active && sub.canceledAt ? <Row label="Marked canceled" value={formatPretty(sub.canceledAt.slice(0, 10), today)} /> : null}
      </dl>

      <div className="mt-4 space-y-2">
        {sub.cancelUrl ? (
          <a
            href={sub.cancelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-brand flex h-12 items-center justify-center gap-2 rounded-2xl text-base"
          >
            Open cancel page
            <ExternalLink className="size-4" aria-hidden />
          </a>
        ) : (
          <button type="button" className="h-12 w-full rounded-2xl border border-border text-base font-extrabold" onClick={() => setEditing(true)}>
            Add a cancel link
          </button>
        )}
        {active ? (
          <button
            type="button"
            className="h-12 w-full rounded-2xl bg-secondary text-base font-extrabold"
            onClick={() => setConfirmCancel(true)}
          >
            Mark as canceled
          </button>
        ) : (
          <button
            type="button"
            className="h-12 w-full rounded-2xl bg-secondary text-base font-extrabold"
            onClick={() => {
              setStatus(sub.id, "active");
              toast.success(`${sub.name} is active again.`);
            }}
          >
            Move back to active
          </button>
        )}
        <button type="button" className="h-12 w-full rounded-2xl text-base font-extrabold" onClick={() => setEditing(true)}>
          Edit
        </button>
        <button
          type="button"
          className="h-12 w-full rounded-2xl text-base font-extrabold text-destructive"
          onClick={() => setConfirmDelete(true)}
        >
          Delete
        </button>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        onOpenChange={setConfirmCancel}
        title={`Mark ${sub.name} as canceled?`}
        description={`Do this only after ${sub.name} confirms it. Renewly will stop the reminders and count ${yearly} a year as money saved. This does not cancel it for you.`}
        confirmLabel="Mark canceled"
        cancelLabel="Not yet"
        onConfirm={() => {
          setStatus(sub.id, "canceled");
          toast.success(`${sub.name} is in money saved.`);
          router.push("/saved");
        }}
      />
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete ${sub.name}?`}
        description={`This only removes it from Renewly. It does not cancel ${sub.name}.`}
        confirmLabel="Delete"
        cancelLabel="Keep it"
        destructive
        onConfirm={() => {
          remove(sub.id);
          toast(`${sub.name} was removed.`);
          router.push("/");
        }}
      />
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-extrabold tracking-wide text-muted-foreground uppercase">{label}</dt>
      <dd className="mt-0.5 text-base font-semibold whitespace-pre-wrap">{value}</dd>
    </div>
  );
}
