/** A calendar date written as "YYYY-MM-DD". Dates in this form sort correctly as text. */
export type IsoDate = string;

const DAY_MS = 24 * 60 * 60 * 1000;

const toUtc = (date: IsoDate) => new Date(`${date}T00:00:00Z`);

const nextDay = (date: IsoDate): IsoDate =>
  new Date(toUtc(date).getTime() + DAY_MS).toISOString().slice(0, 10);

function isWorkingDay(date: IsoDate) {
  const weekday = toUtc(date).getUTCDay();
  return weekday !== 0 && weekday !== 6;
}

/** Day 1 is the first working day after `start`, even if `start` is on a weekend. */
export function addWorkingDays(start: IsoDate, days: number): IsoDate {
  let date = start;
  let counted = 0;
  while (counted < days) {
    date = nextDay(date);
    if (isWorkingDay(date)) counted += 1;
  }
  return date;
}

/** Working days after `from`, up to and including `to`. Negative if `to` is earlier. */
export function workingDaysBetween(from: IsoDate, to: IsoDate): number {
  if (to < from) return -workingDaysBetween(to, from);
  let date = from;
  let counted = 0;
  while (date < to) {
    date = nextDay(date);
    if (isWorkingDay(date)) counted += 1;
  }
  return counted;
}
