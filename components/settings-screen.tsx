"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { InstallHelp } from "@/components/install";
import { useStore } from "@/components/store";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { exportBackup, parseBackup, type BackupFile } from "@/lib/backup";
import { todayString } from "@/lib/dates";
import type { CurrencyCode, LeadDays } from "@/lib/types";
import { CURRENCIES, LEAD_OPTIONS } from "@/lib/types";
import { cn } from "@/lib/utils";

const permissionListeners = new Set<() => void>();

function subscribePermission(onChange: () => void) {
  permissionListeners.add(onChange);
  window.addEventListener("focus", onChange);
  return () => {
    permissionListeners.delete(onChange);
    window.removeEventListener("focus", onChange);
  };
}

function readPermission(): NotificationPermission | "unsupported" {
  if (typeof Notification === "undefined") return "unsupported";
  return Notification.permission;
}

function notifyPermission() {
  permissionListeners.forEach((listener) => listener());
}

const THEMES = [
  { id: "system", label: "System" },
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
] as const;

export function SettingsScreen() {
  const { ready, subs, settings, updateSettings, replaceAll } = useStore();
  const { theme, setTheme } = useTheme();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<BackupFile | null>(null);
  const permission = useSyncExternalStore(subscribePermission, readPermission, () => "default" as const);

  async function toggleNotifications(on: boolean) {
    if (!on) {
      updateSettings({ notificationsEnabled: false });
      return;
    }
    if (typeof Notification === "undefined") {
      notifyPermission();
      toast.error("This browser does not offer notifications. The reminders in the app still work.");
      return;
    }
    const result = await Notification.requestPermission();
    notifyPermission();
    if (result !== "granted") {
      updateSettings({ notificationsEnabled: false });
      toast.error("Notifications stay off until the browser allows them.");
      return;
    }
    updateSettings({ notificationsEnabled: true });
    toast.success("Renewly will notify you before a charge.");
  }

  function exportFile() {
    const backup = exportBackup(subs, settings, theme === "light" || theme === "dark" || theme === "system" ? theme : "system");
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `renewly-backup-${todayString()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Backup downloaded.");
  }

  function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 2_000_000) {
      toast.error("That file is too large to be a Renewly backup.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parseBackup(JSON.parse(String(reader.result)));
        if (!parsed.ok) {
          toast.error(parsed.error);
          return;
        }
        setPending(parsed.data);
        if (parsed.skipped > 0) toast(`${parsed.skipped} unreadable ${parsed.skipped === 1 ? "entry was" : "entries were"} skipped.`);
      } catch {
        toast.error("That file isn't a Renewly backup.");
      }
    };
    reader.readAsText(file);
  }

  const shownPermission = permission;

  return (
    <div className="px-4 pt-5">
      <h1 className="text-2xl font-extrabold tracking-tight">Settings</h1>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
        Reminders, backup, and how Renewly looks. Everything stays on this device.
      </p>

      <section className="mt-5 rounded-3xl bg-card p-4 shadow-card ring-1 ring-border">
        <h2 className="font-extrabold">Warn me before a charge</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          The home screen banner uses this too. Charges in the next 7 days stay highlighted either way.
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {LEAD_OPTIONS.map((days) => (
            <button
              key={days}
              type="button"
              aria-pressed={settings.leadDays === days}
              disabled={!ready}
              onClick={() => updateSettings({ leadDays: days as LeadDays })}
              className={cn(
                "h-12 rounded-2xl text-sm font-extrabold",
                settings.leadDays === days ? "btn-brand" : "bg-secondary",
              )}
            >
              {days} {days === 1 ? "day" : "days"}
            </button>
          ))}
        </div>
      </section>

      <section className="mt-3 rounded-3xl bg-card p-4 shadow-card ring-1 ring-border">
        <div className="flex min-h-12 items-center justify-between gap-4">
          <Label htmlFor="notifications" className="text-base font-extrabold">
            Browser notifications
          </Label>
          <Switch
            id="notifications"
            checked={settings.notificationsEnabled}
            disabled={shownPermission === "denied" || shownPermission === "unsupported"}
            onCheckedChange={(checked) => void toggleNotifications(checked)}
          />
        </div>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {shownPermission === "unsupported"
            ? "This browser does not offer notifications. You will still see reminders when you open Renewly."
            : shownPermission === "denied"
              ? "Notifications are blocked in the browser settings. The in-app reminders still work."
              : "Renewly alerts you when you open the app. On Android it can also check in the background. On iPhone, add Renewly to your Home Screen first, then allow notifications."}
        </p>
      </section>

      <section className="mt-3 rounded-3xl bg-card p-4 shadow-card ring-1 ring-border">
        <h2 className="font-extrabold">Appearance</h2>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {THEMES.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={theme === item.id}
              onClick={() => setTheme(item.id)}
              className={cn("h-12 rounded-2xl text-sm font-extrabold", theme === item.id ? "btn-brand" : "bg-secondary")}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      <section className="mt-3 rounded-3xl bg-card p-4 shadow-card ring-1 ring-border">
        <Label htmlFor="currency" className="text-base font-extrabold">
          Currency
        </Label>
        <select
          id="currency"
          value={settings.currency}
          onChange={(event) => updateSettings({ currency: event.target.value as CurrencyCode })}
          className="mt-3 h-12 w-full rounded-2xl border border-input bg-background px-3 text-base font-bold"
        >
          {CURRENCIES.map((code) => (
            <option key={code} value={code}>
              {code === "USD"
                ? "US dollar"
                : code === "EUR"
                  ? "Euro"
                  : code === "GBP"
                    ? "British pound"
                    : code === "CAD"
                      ? "Canadian dollar"
                      : "Australian dollar"}{" "}
              ({code})
            </option>
          ))}
        </select>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          This only changes the symbol. Amounts stay as you typed them.
        </p>
      </section>

      <section className="mt-3 rounded-3xl bg-card p-4 shadow-card ring-1 ring-border">
        <h2 className="font-extrabold">Backup</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          Export a file before you switch phones. Import replaces the list on this device.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" className="btn-brand h-12 rounded-2xl text-sm" onClick={exportFile} disabled={!ready}>
            Export
          </button>
          <button
            type="button"
            className="h-12 rounded-2xl bg-secondary text-sm font-extrabold"
            onClick={() => fileRef.current?.click()}
          >
            Import
          </button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" onChange={onFile} />
      </section>

      <div className="mt-3">
        <InstallHelp />
      </div>

      <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
        Renewly does not connect to your bank and does not have an account. The list lives in this browser until you clear site data.
      </p>

      <ConfirmDialog
        open={Boolean(pending)}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
        title="Replace the list on this phone?"
        description={
          pending
            ? `The backup has ${pending.subscriptions.length} ${pending.subscriptions.length === 1 ? "subscription" : "subscriptions"}. Importing replaces the ${subs.length} currently on this device.`
            : ""
        }
        confirmLabel="Replace"
        cancelLabel="Keep mine"
        onConfirm={() => {
          if (!pending) return;
          replaceAll(pending.subscriptions, pending.settings);
          if (pending.theme) setTheme(pending.theme);
          toast.success("Backup imported.");
          setPending(null);
        }}
      />
    </div>
  );
}
