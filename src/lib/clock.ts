import { FIXED_TODAY } from "./config";
import type { IsoDate } from "./working-days";

const pad = (value: number) => String(value).padStart(2, "0");

export function today(): IsoDate {
  if (FIXED_TODAY) return FIXED_TODAY;
  const date = new Date();
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The app's date with the real time of day, so history lines up with today(). */
export function now(): Date {
  const time = new Date();
  const clock = [time.getHours(), time.getMinutes(), time.getSeconds()].map(pad).join(":");
  return new Date(`${today()}T${clock}`);
}
