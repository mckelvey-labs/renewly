"use client";

import { useSyncExternalStore } from "react";
import { Share } from "lucide-react";
import { Button } from "@/components/ui/button";
import { INSTALL_DISMISS_KEY } from "@/lib/types";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferred = event as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    notify();
  });
}

function subscribeInstall(onChange: () => void) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

function readIos() {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function readStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    ("standalone" in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone))
  );
}

export function useInstall() {
  const canPrompt = useSyncExternalStore(subscribeInstall, () => Boolean(deferred), () => false);
  const ios = useSyncExternalStore(subscribeInstall, readIos, () => false);
  const standalone = useSyncExternalStore(subscribeInstall, readStandalone, () => false);

  async function promptInstall() {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice;
    deferred = null;
    notify();
  }

  return { canPrompt, ios, standalone, promptInstall };
}

export function installDismissed(): boolean {
  try {
    return localStorage.getItem(INSTALL_DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

const dismissListeners = new Set<() => void>();

export function dismissInstall() {
  try {
    localStorage.setItem(INSTALL_DISMISS_KEY, "1");
  } catch {
    /* the card can still be closed for this visit */
  }
  dismissListeners.forEach((listener) => listener());
}

export function useInstallVisible() {
  return useSyncExternalStore(
    (onChange) => {
      dismissListeners.add(onChange);
      return () => dismissListeners.delete(onChange);
    },
    () => !installDismissed(),
    () => false,
  );
}

export function InstallHelp({ compact = false }: { compact?: boolean }) {
  const { canPrompt, ios, standalone, promptInstall } = useInstall();
  if (standalone) return null;
  return (
    <div className="rounded-3xl bg-card p-4 shadow-card ring-1 ring-foreground/5">
      <div className="flex items-start gap-3">
        <Share className="mt-0.5 size-5 shrink-0" aria-hidden />
        <div>
          <h2 className="font-extrabold">{compact ? "Keep Renewly on your home screen" : "Add Renewly to your home screen"}</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {ios
              ? "In Safari, tap Share, then Add to Home Screen. On iPhone, notifications work after it's installed."
              : "It opens like an app and still works if you lose signal."}
          </p>
        </div>
      </div>
      {canPrompt ? (
        <Button type="button" className="btn-brand mt-3 h-12 w-full rounded-2xl text-base" onClick={() => void promptInstall()}>
          Install Renewly
        </Button>
      ) : null}
    </div>
  );
}
