import type { Schedule } from "./types";

export function periodsPerYear(schedule: Schedule): number {
  const every = Math.max(1, Math.floor(schedule.customEvery) || 1);
  switch (schedule.cycle) {
    case "weekly":
      return 52;
    case "monthly":
      return 12;
    case "yearly":
      return 1;
    case "custom":
      switch (schedule.customUnit) {
        case "day":
          return 365 / every;
        case "week":
          return 52 / every;
        case "month":
          return 12 / every;
        case "year":
          return 1 / every;
      }
  }
}

export function yearlyCents(priceCents: number, schedule: Schedule): number {
  return priceCents * periodsPerYear(schedule);
}

export function monthlyCents(priceCents: number, schedule: Schedule): number {
  return yearlyCents(priceCents, schedule) / 12;
}
