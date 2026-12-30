import { describe, expect, it } from "vitest";
import { addWorkingDays, workingDaysBetween } from "@/lib/working-days";

describe("addWorkingDays", () => {
  it.each([
    ["starts counting the day after", "2027-01-11", 1, "2027-01-12"],
    ["skips the weekend after a Friday", "2027-01-08", 1, "2027-01-11"],
    ["starts on Monday when received on a Saturday", "2027-01-02", 1, "2027-01-04"],
    ["starts on Monday when received on a Sunday", "2027-01-03", 1, "2027-01-04"],
    ["counts public holidays as working days", "2026-12-24", 6, "2027-01-01"],
    ["crosses two weekends", "2027-01-04", 10, "2027-01-18"],
  ])("%s", (_name, start, days, expected) => {
    expect(addWorkingDays(start, days)).toBe(expected);
  });
});

describe("workingDaysBetween", () => {
  it.each([
    ["2027-01-11", "2027-01-11", 0],
    ["2027-01-08", "2027-01-11", 1],
    ["2027-01-11", "2027-01-08", -1],
    ["2027-01-11", "2027-01-18", 5],
  ])("from %s to %s is %i", (from, to, expected) => {
    expect(workingDaysBetween(from, to)).toBe(expected);
  });
});
