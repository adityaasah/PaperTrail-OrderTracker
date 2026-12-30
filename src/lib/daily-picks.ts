import type { Order, Stage } from "@/generated/prisma/client";
import { dueDate, STEPS } from "./order-rules";
import { type IsoDate, workingDaysBetween } from "./working-days";

export const PICKS_PER_DAY = 10;

type OpenStage = Exclude<Stage, "DELIVERED">;

/** What the team can do next at each stage, and whether it's their move. */
const NEXT_STEP: Record<OpenStage, { task: string; ourMove: boolean }> = {
  RECEIVED: { task: "Check the documents", ourMove: true },
  DOCS_CHECKED: { task: "Submit the application", ourMove: true },
  ISSUED: { task: "Deliver the document", ourMove: true },
  SUBMITTED: { task: "Chase the issuing authority", ourMove: false },
  ON_HOLD: { task: "Chase whatever is holding this up", ourMove: false },
};

const days = (count: number) => `${count} working day${count === 1 ? "" : "s"}`;

function describeDeadline(deadline: IsoDate, name: string, today: IsoDate) {
  if (deadline === today) return `${name} is today`;
  const count = workingDaysBetween(today, deadline);
  return count < 0 ? `${name} passed ${days(-count)} ago` : `${name} is in ${days(count)}`;
}

function toPick<T extends Order>(order: T, today: IsoDate) {
  const due = dueDate(order);
  const customerIsSooner = order.neededBy !== null && order.neededBy < due;
  const deadline = customerIsSooner ? order.neededBy! : due;
  const name = customerIsSooner ? "Customer's date" : "Our due date";
  return {
    order,
    deadline,
    ...NEXT_STEP[order.stage as OpenStage],
    reason: describeDeadline(deadline, name, today),
  };
}

const progress = (order: Order) => STEPS.findIndex((stage) => stage === order.stage);

/**
 * Picks the orders to work on today:
 * 1. orders the team can move forward come before orders waiting on someone else
 * 2. then the earliest deadline, using the customer's date if it is before ours
 * 3. then the order closest to finished, then the one received first
 */
export function pickOrders<T extends Order>(orders: T[], today: IsoDate, limit = PICKS_PER_DAY) {
  return orders
    .filter((order) => order.stage !== "DELIVERED")
    .map((order) => toPick(order, today))
    .sort(
      (a, b) =>
        Number(b.ourMove) - Number(a.ourMove) ||
        a.deadline.localeCompare(b.deadline) ||
        progress(b.order) - progress(a.order) ||
        a.order.receivedOn.localeCompare(b.order.receivedOn) ||
        a.order.reference.localeCompare(b.order.reference),
    )
    .slice(0, limit);
}
