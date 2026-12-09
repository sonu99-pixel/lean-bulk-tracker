import type { Settings } from "./types";

export const KG_PER_LB = 0.45359237;
export const CM_PER_IN = 2.54;

export function weightLabel(u: Settings["units"]) { return u === "metric" ? "kg" : "lb"; }
export function lengthLabel(u: Settings["units"]) { return u === "metric" ? "cm" : "in"; }

export function kgToDisplay(kg: number, u: Settings["units"]): number {
  return u === "metric" ? round1(kg) : round1(kg / KG_PER_LB);
}
export function displayToKg(v: number, u: Settings["units"]): number {
  return u === "metric" ? v : v * KG_PER_LB;
}
export function cmToDisplay(cm: number, u: Settings["units"]): number {
  return u === "metric" ? round1(cm) : round1(cm / CM_PER_IN);
}
export function displayToCm(v: number, u: Settings["units"]): number {
  return u === "metric" ? v : v * CM_PER_IN;
}
export function round1(v: number) { return Math.round(v * 10) / 10; }
