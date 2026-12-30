import { describe, expect, it } from "vitest";
import type { Order } from "@/generated/prisma/client";
import { pickOrders } from "@/lib/daily-picks";
import orders from "../prisma/orders.json";

const TODAY = "2027-01-11";
const sample = orders.map((order, id) => ({ id, ...order })) as Order[];
const references = (picks: ReturnType<typeof pickOrders>) =>
  picks.map((pick) => pick.order.reference);

describe("pickOrders", () => {
  it("picks ten of the sample orders in the expected order", () => {
    expect(references(pickOrders(sample, TODAY))).toEqual([
      // Our move, earliest deadline first
      "PT-1010",
      "PT-1012",
      "PT-1002",
      "PT-1003",
      "PT-1007",
      "PT-1008",
      "PT-1011",
      // Waiting on someone else
      "PT-1009",
      "PT-1001",
      "PT-1006",
    ]);
  });

  it("uses the customer's date when it is before our due date", () => {
    const pick = pickOrders(sample, TODAY).find(({ order }) => order.reference === "PT-1011");
    expect(pick).toMatchObject({
      deadline: "2027-01-14",
      reason: "Customer's date is in 3 working days",
    });
  });

  it("ignores a customer's date that is after our due date", () => {
    const pick = pickOrders(sample, TODAY).find(({ order }) => order.reference === "PT-1002");
    expect(pick).toMatchObject({ deadline: "2027-01-11", reason: "Our due date is today" });
  });

  it("never picks delivered orders or more than the limit", () => {
    expect(references(pickOrders(sample, TODAY, 99))).not.toContain("PT-1005");
    expect(pickOrders(sample, TODAY, 3)).toHaveLength(3);
  });
});
