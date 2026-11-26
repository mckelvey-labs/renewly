"use client";

import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { cycleSuffix, formatMoney } from "@/lib/format";
import { CATEGORIES, PRESETS, type Preset } from "@/lib/presets";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

export function PresetPicker({ onPick, onCustom }: { onPick: (preset: Preset) => void; onCustom: () => void }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "all">("all");
  const q = query.trim().toLowerCase();

  const visible = useMemo(
    () =>
      PRESETS.filter((preset) => {
        if (category !== "all" && preset.category !== category) return false;
        if (!q) return true;
        return preset.name.toLowerCase().includes(q);
      }),
    [category, q],
  );

  const groups = CATEGORIES.map((item) => ({
    ...item,
    presets: visible.filter((preset) => preset.category === item.id),
  })).filter((group) => group.presets.length > 0);

  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight">What do you pay for?</h1>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
        Pick a service to fill in the name and the official cancel page. Prices are typical U.S. rates — change them to match your bill.
      </p>
      <label className="mt-4 block">
        <span className="sr-only">Search services</span>
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search Netflix, gym, Adobe…"
          className="h-12 rounded-2xl px-4 text-base md:text-base"
        />
      </label>
      <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        <Chip active={category === "all"} onClick={() => setCategory("all")}>
          All
        </Chip>
        {CATEGORIES.map((item) => (
          <Chip key={item.id} active={category === item.id} onClick={() => setCategory(item.id)}>
            {item.label}
          </Chip>
        ))}
      </div>
      <button
        type="button"
        onClick={onCustom}
        className="mt-3 flex h-12 w-full items-center justify-center rounded-2xl border border-dashed border-foreground/25 text-base font-extrabold"
      >
        Something else
      </button>
      {groups.length === 0 ? (
        <p className="mt-6 text-sm font-semibold text-muted-foreground">No match. Use “Something else” and type it in.</p>
      ) : (
        groups.map((group) => (
          <section key={group.id} className="mt-5">
            <h2 className="mb-2 text-sm font-extrabold tracking-wide text-muted-foreground uppercase">{group.label}</h2>
            <div className="grid grid-cols-2 gap-2">
              {group.presets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onPick(preset)}
                  className="flex min-h-[4.75rem] items-center gap-2 rounded-2xl bg-card px-3 text-left shadow-card ring-1 ring-border active:scale-[0.99]"
                >
                  <span
                    aria-hidden
                    className="flex size-10 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold text-white"
                    style={{ backgroundColor: group.swatch }}
                  >
                    {preset.name.charAt(0)}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm leading-tight font-extrabold">{preset.name}</span>
                    <span className="mt-0.5 block text-xs font-semibold text-muted-foreground">
                      ~{formatMoney(preset.priceCents, "USD")}
                      {cycleSuffix({
                        cycle: preset.cycle,
                        customEvery: preset.customEvery ?? 1,
                        customUnit: preset.customUnit ?? "month",
                      })}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "h-10 shrink-0 rounded-full px-3 text-sm font-extrabold",
        active ? "btn-brand" : "bg-secondary text-foreground",
      )}
    >
      {children}
    </button>
  );
}
