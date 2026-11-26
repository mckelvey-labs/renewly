"use client";

import { useSyncExternalStore } from "react";
import { todayString } from "@/lib/dates";

function subscribe(onChange: () => void) {
  const id = window.setInterval(onChange, 60 * 60 * 1000);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.clearInterval(id);
    document.removeEventListener("visibilitychange", onChange);
  };
}

export function useToday() {
  return useSyncExternalStore(subscribe, todayString, () => "");
}
