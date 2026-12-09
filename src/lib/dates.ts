// All "day" values are local YYYY-MM-DD strings in the user's timezone.
import type { Weekday } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");

export function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function today(): string {
  return toDateStr(new Date());
}
export function parseDate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0); // noon avoids DST edge cases
}
export function addDays(s: string, n: number): string {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}
export function diffDays(a: string, b: string): number {
  return Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / 86_400_000);
}
/** ISO weekday: 1 = Monday ... 7 = Sunday */
export function weekdayOf(s: string): Weekday {
  const js = parseDate(s).getDay(); // 0 = Sunday
  return (js === 0 ? 7 : js) as Weekday;
}
export function weekStart(s: string): string {
  return addDays(s, -(weekdayOf(s) - 1));
}
export function weekDays(start: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}
export function isFuture(s: string, ref = today()): boolean {
  return s > ref;
}
export function isPast(s: string, ref = today()): boolean {
  return s < ref;
}
export const WEEKDAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const WEEKDAY_LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function fmtLong(s: string): string {
  const d = parseDate(s);
  return `${WEEKDAY_LONG[weekdayOf(s) - 1]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}
export function fmtShort(s: string): string {
  const d = parseDate(s);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}
export function fmtRange(start: string): string {
  const end = addDays(start, 6);
  return `${fmtShort(start)} – ${fmtShort(end)}`;
}
export function dayOfMonth(s: string): number {
  return parseDate(s).getDate();
}
export function monthShort(s: string): string {
  return MONTHS[parseDate(s).getMonth()];
}
