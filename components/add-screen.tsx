"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PresetPicker } from "@/components/preset-picker";
import { useStore } from "@/components/store";
import { SubscriptionForm } from "@/components/sub-form";
import { centsToInput, formatPretty } from "@/lib/format";
import { emptyDraft, type Draft } from "@/lib/form";
import type { Preset } from "@/lib/presets";
import type { SubInput } from "@/lib/types";

function draftFromPreset(preset: Preset): Draft {
  return {
    ...emptyDraft(),
    name: preset.name,
    price: centsToInput(preset.priceCents),
    cycle: preset.cycle,
    customEvery: String(preset.customEvery ?? 1),
    customUnit: preset.customUnit ?? "month",
    category: preset.category,
    cancelUrl: preset.cancelUrl,
    presetId: preset.id,
  };
}

export function AddScreen() {
  const { settings, add } = useStore();
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [priceHint, setPriceHint] = useState("The amount that actually leaves your account.");

  function onSave(value: SubInput) {
    const result = add(value);
    if (result.rolledTo) {
      toast(`That date already passed, so the next charge is ${formatPretty(result.rolledTo)}.`);
    } else {
      toast.success(`${value.name} is on your list.`);
    }
    router.push("/");
  }

  if (!draft) {
    return (
      <div className="px-4 pt-5">
        <PresetPicker
          onCustom={() => {
            setPriceHint("The amount that actually leaves your account.");
            setDraft(emptyDraft());
          }}
          onPick={(preset) => {
            setPriceHint("Typical U.S. price. Change it to match your bill.");
            setDraft(draftFromPreset(preset));
          }}
        />
      </div>
    );
  }

  return (
    <div className="px-4 pt-5">
      <h1 className="mb-4 text-2xl font-extrabold tracking-tight">
        {draft.presetId ? draft.name : "New subscription"}
      </h1>
      <SubscriptionForm
        initial={draft}
        currency={settings.currency}
        submitLabel="Save subscription"
        priceHint={priceHint}
        onSave={onSave}
        onCancel={() => setDraft(null)}
      />
    </div>
  );
}
