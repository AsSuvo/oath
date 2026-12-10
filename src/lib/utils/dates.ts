import { format } from "date-fns";
import type { DayKey } from "@/types/tracker";

// Check-ins belong to a local calendar day. Session timestamps are UTC instants.
export function localDay(date: Date): DayKey {
  return format(date, "yyyy-MM-dd") as DayKey;
}
