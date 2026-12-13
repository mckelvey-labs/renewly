"use client";

import { createContext, useContext, useEffect, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { rollForward, todayString } from "@/lib/dates";
import { readSnapshot, writeSnapshot } from "@/lib/idb";
import { planNotices, rollSubscriptions } from "@/lib/model";
import { loadSettings, loadSubscriptions, saveSettings, saveSubscriptions } from "@/lib/storage";
import type { NotifySnapshot, Settings, SubInput, Subscription, SubStatus } from "@/lib/types";
import { DEFAULT_SETTINGS } from "@/lib/types";

interface StoreState {
  subs: Subscription[];
  settings: Settings;
  ready: boolean;
}

const SERVER_STATE: StoreState = {
  subs: [],
  settings: DEFAULT_SETTINGS,
  ready: false,
};

let clientState: StoreState | null = null;
let rollNote: string | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit(next: StoreState) {
  clientState = next;
  listeners.forEach((listener) => listener());
}

function ensureClient(): StoreState {
  if (clientState) return clientState;
  const loadedSubs = loadSubscriptions();
  const loadedSettings = loadSettings();
  const rolled = rollSubscriptions(loadedSubs);
  clientState = { subs: rolled.subs, settings: loadedSettings, ready: true };
  if (rolled.changes.length) {
    saveSubscriptions(rolled.subs);
    const first = rolled.changes[0];
    rollNote =
      rolled.changes.length === 1 && first
        ? `${first.name} already renewed, so the next date is ${first.to}.`
        : `Moved ${rolled.changes.length} renewal dates forward. They had already passed.`;
  }
  return clientState;
}

function commit(next: StoreState, persist: { subs?: boolean; settings?: boolean } = { subs: true, settings: true }) {
  emit(next);
  if (persist.subs && !saveSubscriptions(next.subs)) {
    toast.error("Could not save on this device. Free a little space and try again.");
  }
  if (persist.settings && !saveSettings(next.settings)) {
    toast.error("Could not save on this device. Free a little space and try again.");
  }
}

function snapshotOf(state: StoreState): NotifySnapshot {
  return {
    leadDays: state.settings.leadDays,
    enabled: state.settings.notificationsEnabled,
    currency: state.settings.currency,
    notifiedKeys: state.settings.notifiedKeys,
    subs: state.subs.map((sub) => ({
      id: sub.id,
      name: sub.name,
      priceCents: sub.priceCents,
      cycle: sub.cycle,
      customEvery: sub.customEvery,
      customUnit: sub.customUnit,
      nextRenewal: sub.nextRenewal,
      trialEnds: sub.trialEnds,
      status: sub.status,
    })),
  };
}

export function addSubscription(input: SubInput) {
  const current = ensureClient();
  const rolled = rollForward(input.nextRenewal, input, todayString());
  const now = new Date().toISOString();
  const created: Subscription = {
    ...input,
    name: input.name.trim(),
    notes: input.notes.trim(),
    id: crypto.randomUUID(),
    nextRenewal: rolled.date,
    status: "active",
    canceledAt: null,
    createdAt: now,
    updatedAt: now,
  };
  commit({ ...current, subs: [...current.subs, created] });
  return { id: created.id, rolledTo: rolled.steps ? rolled.date : null };
}

export function updateSubscription(id: string, input: SubInput) {
  const current = ensureClient();
  const existing = current.subs.find((sub) => sub.id === id);
  if (!existing) return { rolledTo: null as string | null };
  const rolled =
    existing.status === "active"
      ? rollForward(input.nextRenewal, input, todayString())
      : { date: input.nextRenewal, steps: 0 };
  const nextSub: Subscription = {
    ...existing,
    ...input,
    name: input.name.trim(),
    notes: input.notes.trim(),
    nextRenewal: rolled.date,
    updatedAt: new Date().toISOString(),
  };
  commit({ ...current, subs: current.subs.map((sub) => (sub.id === id ? nextSub : sub)) });
  return { rolledTo: rolled.steps ? rolled.date : null };
}

export function removeSubscription(id: string) {
  const current = ensureClient();
  commit({ ...current, subs: current.subs.filter((sub) => sub.id !== id) });
}

export function setSubscriptionStatus(id: string, status: SubStatus) {
  const current = ensureClient();
  const today = todayString();
  commit({
    ...current,
    subs: current.subs.map((sub) => {
      if (sub.id !== id) return sub;
      if (status === "canceled") {
        return { ...sub, status, canceledAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      }
      const rolled = rollForward(sub.nextRenewal, sub, today);
      return {
        ...sub,
        status: "active" as const,
        canceledAt: null,
        nextRenewal: rolled.date,
        updatedAt: new Date().toISOString(),
      };
    }),
  });
}

export function replaceSubscriptions(subs: Subscription[], settings: Settings) {
  commit({ subs, settings, ready: true });
}

export function patchSettings(patch: Partial<Settings>) {
  const current = ensureClient();
  commit({ ...current, settings: { ...current.settings, ...patch } }, { settings: true, subs: false });
}

function useReminders(state: StoreState) {
  useEffect(() => {
    if (!state.ready) return;
    if (rollNote) {
      toast(rollNote);
      rollNote = null;
    }
    let cancel = false;
    readSnapshot()
      .then((snap) => {
        if (cancel || !snap?.notifiedKeys?.length || !clientState) return;
        const merged = [...new Set([...clientState.settings.notifiedKeys, ...snap.notifiedKeys])].slice(-200);
        if (merged.join("|") === clientState.settings.notifiedKeys.join("|")) return;
        commit(
          { ...clientState, settings: { ...clientState.settings, notifiedKeys: merged } },
          { settings: true, subs: false },
        );
      })
      .catch(() => {
        /* the banner still shows reminders */
      });
    return () => {
      cancel = true;
    };
  }, [state.ready]);

  useEffect(() => {
    if (!state.ready) return;
    writeSnapshot(snapshotOf(state)).catch(() => {
      /* localStorage is the copy you can export */
    });
  }, [state]);

  useEffect(() => {
    if (!state.ready || !state.settings.notificationsEnabled) return;
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const plan = planNotices(
      state.subs,
      state.settings.leadDays,
      state.settings.notifiedKeys,
      todayString(),
      state.settings.currency,
    );
    if (!plan.notices.length) return;
    for (const notice of plan.notices) {
      try {
        new Notification(notice.title, {
          body: notice.body,
          tag: notice.tag,
          icon: "/icons/icon-192.png",
        });
      } catch {
        /* the home banner still shows the warning */
      }
    }
    commit(
      { ...state, settings: { ...state.settings, notifiedKeys: plan.keys } },
      { settings: true, subs: false },
    );
  }, [state]);

  useEffect(() => {
    if (!state.ready) return;
    const tick = () => {
      if (!clientState) return;
      const rolled = rollSubscriptions(clientState.subs);
      if (!rolled.changes.length) return;
      commit({ ...clientState, subs: rolled.subs });
      const first = rolled.changes[0];
      toast(
        rolled.changes.length === 1 && first
          ? `${first.name} already renewed, so the next date is ${first.to}.`
          : `Moved ${rolled.changes.length} renewal dates forward.`,
      );
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    const id = window.setInterval(tick, 60 * 60 * 1000);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(id);
    };
  }, [state.ready]);

  useEffect(() => {
    if (!state.ready || !state.settings.notificationsEnabled || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.ready
      .then(async (registration) => {
        const periodic = (
          registration as ServiceWorkerRegistration & {
            periodicSync?: { register: (tag: string, options: { minInterval: number }) => Promise<void> };
          }
        ).periodicSync;
        if (!periodic) return;
        await periodic.register("renewly-check", { minInterval: 12 * 60 * 60 * 1000 });
      })
      .catch(() => {
        /* background checks are optional */
      });
  }, [state.ready, state.settings.notificationsEnabled]);
}

const StoreContext = createContext<StoreState>(SERVER_STATE);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const state = useSyncExternalStore(subscribe, ensureClient, () => SERVER_STATE);
  useReminders(state);
  return <StoreContext.Provider value={state}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const state = useContext(StoreContext);
  return {
    ready: state.ready,
    subs: state.subs,
    settings: state.settings,
    add: addSubscription,
    update: updateSubscription,
    remove: removeSubscription,
    setStatus: setSubscriptionStatus,
    replaceAll: replaceSubscriptions,
    updateSettings: patchSettings,
  };
}
