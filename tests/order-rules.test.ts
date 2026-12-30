import { describe, expect, it } from "vitest";
import type { Service, Stage } from "@/generated/prisma/client";
import { applyAction, dueDate, type Position, RuleError, timing } from "@/lib/order-rules";
import orders from "../prisma/orders.json";

const TODAY = "2027-01-11";

const at = (stage: Stage, heldFrom: Stage | null = null): Position => ({
  stage,
  stageSince: "2027-01-05",
  heldFrom,
  holdReason: heldFrom ? "Missing form" : null,
});

describe("due date and timing of the sample orders", () => {
  // Worked out by hand on a calendar, not copied from the app's output.
  it.each([
    ["PT-1001", "2027-01-07", "LATE"],
    ["PT-1002", "2027-01-11", "AT_RISK"], // due today
    ["PT-1003", "2027-01-12", "AT_RISK"],
    ["PT-1004", "2027-01-18", "ON_TRACK"],
    ["PT-1005", "2026-12-30", "DELIVERED"], // delivered after its due date
    ["PT-1006", "2027-01-15", "ON_TRACK"], // received on a Saturday
    ["PT-1007", "2027-01-13", "AT_RISK"], // exactly 2 working days left
    ["PT-1008", "2027-01-13", "AT_RISK"],
    ["PT-1009", "2027-01-06", "LATE"], // on hold, and still late
    ["PT-1010", "2027-01-08", "LATE"],
    ["PT-1011", "2027-01-22", "ON_TRACK"],
    ["PT-1012", "2027-01-08", "LATE"],
  ])("%s is due %s and is %s", (reference, due, expected) => {
    const row = orders.find((order) => order.reference === reference)!;
    const order = { ...row, service: row.service as Service, stage: row.stage as Stage };
    expect(dueDate(order)).toBe(due);
    expect(timing(order, TODAY)).toBe(expected);
  });

  it("counts working days, not calendar days, for at risk", () => {
    // Due Tuesday 12 January. From Friday 8 January that is 2 working days away.
    const order = { service: "FINGERPRINT", receivedOn: "2027-01-07", stage: "RECEIVED" } as const;
    expect(timing(order, "2027-01-07")).toBe("ON_TRACK");
    expect(timing(order, "2027-01-08")).toBe("AT_RISK");
  });
});

describe("moving to the next stage", () => {
  it.each([
    ["RECEIVED", "DOCS_CHECKED"],
    ["DOCS_CHECKED", "SUBMITTED"],
    ["SUBMITTED", "ISSUED"],
    ["ISSUED", "DELIVERED"],
  ] as const)("%s goes to %s", (from, to) => {
    expect(applyAction(at(from), "ADVANCE", TODAY)).toEqual({
      stage: to,
      stageSince: TODAY,
      heldFrom: null,
      holdReason: null,
    });
  });

  it("is refused for delivered and on-hold orders", () => {
    expect(() => applyAction(at("DELIVERED"), "ADVANCE", TODAY)).toThrow(RuleError);
    expect(() => applyAction(at("ON_HOLD", "RECEIVED"), "ADVANCE", TODAY)).toThrow(RuleError);
  });
});

describe("holding and releasing", () => {
  it.each(["RECEIVED", "DOCS_CHECKED", "SUBMITTED", "ISSUED"] as const)(
    "an order held from %s returns there",
    (stage) => {
      const held = applyAction(at(stage), "HOLD", TODAY, "  Missing form ");
      expect(held).toEqual({
        stage: "ON_HOLD",
        stageSince: TODAY,
        heldFrom: stage,
        holdReason: "Missing form",
      });
      expect(applyAction(held, "RELEASE", TODAY).stage).toBe(stage);
    },
  );

  it.each([undefined, "", "   "])("needs a reason (%j)", (reason) => {
    expect(() => applyAction(at("RECEIVED"), "HOLD", TODAY, reason)).toThrow(RuleError);
  });

  it("is refused for delivered orders and orders already on hold", () => {
    expect(() => applyAction(at("DELIVERED"), "HOLD", TODAY, "x")).toThrow(RuleError);
    expect(() => applyAction(at("ON_HOLD", "RECEIVED"), "HOLD", TODAY, "x")).toThrow(RuleError);
  });

  it("can't release an order that isn't on hold", () => {
    expect(() => applyAction(at("SUBMITTED"), "RELEASE", TODAY)).toThrow(RuleError);
  });
});
