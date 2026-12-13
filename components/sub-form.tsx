"use client";

import { useRef, useState } from "react";
import { hostnameOf } from "@/lib/format";
import { type Draft, type DraftErrors, validateDraft } from "@/lib/form";
import { CATEGORIES } from "@/lib/presets";
import type { CurrencyCode, CustomUnit, Cycle, SubInput } from "@/lib/types";
import { currencySymbol } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const CYCLES: { id: Cycle; label: string }[] = [
  { id: "weekly", label: "Weekly" },
  { id: "monthly", label: "Monthly" },
  { id: "yearly", label: "Yearly" },
  { id: "custom", label: "Custom" },
];

const UNITS: { id: CustomUnit; label: string }[] = [
  { id: "day", label: "Days" },
  { id: "week", label: "Weeks" },
  { id: "month", label: "Months" },
  { id: "year", label: "Years" },
];

export function SubscriptionForm({
  initial,
  currency,
  submitLabel,
  priceHint,
  onSave,
  onCancel,
}: {
  initial: Draft;
  currency: CurrencyCode;
  submitLabel: string;
  priceHint: string;
  onSave: (value: SubInput) => void;
  onCancel?: () => void;
}) {
  const [draft, setDraft] = useState<Draft>(initial);
  const [errors, setErrors] = useState<DraftErrors>({});
  const lock = useRef(false);
  const symbol = currencySymbol(currency);

  function patch(partial: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...partial }));
  }

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const result = validateDraft(draft);
    setErrors(result.errors);
    if (!result.value) {
      const first = (["name", "price", "customEvery", "nextRenewal", "trialEnds", "cancelUrl"] as const).find(
        (key) => result.errors[key],
      );
      if (first) document.getElementById(first)?.focus();
      return;
    }
    if (lock.current) return;
    lock.current = true;
    onSave(result.value);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <Field label="Name" htmlFor="name" error={errors.name}>
        <Input
          id="name"
          value={draft.name}
          onChange={(event) => patch({ name: event.target.value })}
          autoComplete="off"
          maxLength={80}
          aria-invalid={Boolean(errors.name)}
          className="h-12 rounded-2xl px-4 text-base md:text-base"
        />
      </Field>

      <Field label="Price" htmlFor="price" error={errors.price} hint={priceHint}>
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-lg font-extrabold text-muted-foreground">
            {symbol}
          </span>
          <Input
            id="price"
            inputMode="decimal"
            value={draft.price}
            onChange={(event) => patch({ price: event.target.value })}
            aria-invalid={Boolean(errors.price)}
            className="h-14 rounded-2xl pr-4 pl-10 text-2xl font-extrabold md:text-2xl"
          />
        </div>
      </Field>

      <fieldset>
        <legend className="mb-2 text-sm font-extrabold">Billing cycle</legend>
        <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Billing cycle">
          {CYCLES.map((cycle) => (
            <button
              key={cycle.id}
              type="button"
              role="radio"
              aria-checked={draft.cycle === cycle.id}
              onClick={() => patch({ cycle: cycle.id })}
              className={cn(
                "h-12 rounded-2xl text-sm font-extrabold",
                draft.cycle === cycle.id ? "btn-brand" : "bg-secondary",
              )}
            >
              {cycle.label}
            </button>
          ))}
        </div>
      </fieldset>

      {draft.cycle === "custom" ? (
        <Field label="Repeat every" htmlFor="customEvery" error={errors.customEvery}>
          <div className="grid grid-cols-[6rem_1fr] gap-2">
            <Input
              id="customEvery"
              inputMode="numeric"
              value={draft.customEvery}
              onChange={(event) => patch({ customEvery: event.target.value.replace(/[^0-9]/g, "") })}
              aria-invalid={Boolean(errors.customEvery)}
              className="h-12 rounded-2xl px-4 text-base md:text-base"
            />
            <select
              aria-label="Interval"
              value={draft.customUnit}
              onChange={(event) => patch({ customUnit: event.target.value as CustomUnit })}
              className="h-12 rounded-2xl border border-input bg-background px-3 text-base font-bold"
            >
              {UNITS.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.label}
                </option>
              ))}
            </select>
          </div>
        </Field>
      ) : null}

      <Field
        label="Next charge"
        htmlFor="nextRenewal"
        error={errors.nextRenewal}
        hint="Check a receipt or the service's account page if you're not sure."
      >
        <Input
          id="nextRenewal"
          type="date"
          value={draft.nextRenewal}
          onChange={(event) => patch({ nextRenewal: event.target.value })}
          aria-invalid={Boolean(errors.nextRenewal)}
          className="h-12 rounded-2xl px-4 text-base md:text-base"
        />
      </Field>

      <fieldset>
        <legend className="mb-2 text-sm font-extrabold">Category</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((category) => (
            <button
              key={category.id}
              type="button"
              aria-pressed={draft.category === category.id}
              onClick={() => patch({ category: category.id })}
              className={cn(
                "h-10 rounded-full px-3 text-sm font-extrabold",
                draft.category === category.id ? "btn-brand" : "bg-secondary",
              )}
            >
              {category.label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="rounded-3xl bg-secondary/70 p-4">
        <button
          type="button"
          className="flex min-h-12 w-full items-center justify-between text-left font-extrabold"
          aria-expanded={draft.trialEnabled}
          onClick={() => patch({ trialEnabled: !draft.trialEnabled })}
        >
          Free trial end date
          <span className="text-sm font-bold text-muted-foreground">{draft.trialEnabled ? "On" : "Optional"}</span>
        </button>
        {draft.trialEnabled ? (
          <Field label="Trial ends" htmlFor="trialEnds" error={errors.trialEnds} hint="Often the same day the first payment hits.">
            <Input
              id="trialEnds"
              type="date"
              value={draft.trialEnds}
              onChange={(event) => patch({ trialEnds: event.target.value })}
              aria-invalid={Boolean(errors.trialEnds)}
              className="mt-2 h-12 rounded-2xl bg-background px-4 text-base md:text-base"
            />
          </Field>
        ) : null}
      </div>

      <Field label="Note" htmlFor="notes" hint="Optional. Only stored on this device.">
        <Textarea
          id="notes"
          value={draft.notes}
          maxLength={500}
          onChange={(event) => patch({ notes: event.target.value })}
          className="min-h-24 rounded-2xl px-4 text-base md:text-base"
        />
      </Field>

      <Field
        label="Cancel page"
        htmlFor="cancelUrl"
        error={errors.cancelUrl}
        hint={
          draft.cancelUrl && hostnameOf(draft.cancelUrl)
            ? `Opens ${hostnameOf(draft.cancelUrl)} so you can cancel there.`
            : "Paste the service's manage or cancel page, if you have it."
        }
      >
        <Input
          id="cancelUrl"
          type="url"
          inputMode="url"
          placeholder="https://"
          value={draft.cancelUrl}
          onChange={(event) => patch({ cancelUrl: event.target.value })}
          aria-invalid={Boolean(errors.cancelUrl)}
          className="h-12 rounded-2xl px-4 text-base md:text-base"
        />
      </Field>

      <div className="pt-2">
        <Button type="submit" className="btn-brand h-12 w-full rounded-2xl text-base">
          {submitLabel}
        </Button>
        {onCancel ? (
          <Button type="button" variant="ghost" className="mt-1 h-11 w-full rounded-2xl text-base font-bold" onClick={onCancel}>
            Back
          </Button>
        ) : null}
      </div>
    </form>
  );
}

function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor} className="text-sm font-extrabold">
        {label}
      </Label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="text-sm font-bold text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${htmlFor}-hint`} className="text-sm leading-relaxed text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
