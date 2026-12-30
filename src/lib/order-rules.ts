import type { Action, Order, Service, Stage } from "@/generated/prisma/client";
import { addWorkingDays, type IsoDate } from "./working-days";

/** The stages an order moves through, in order. ON_HOLD is a pause, not a step. */
export const STEPS = ["RECEIVED", "DOCS_CHECKED", "SUBMITTED", "ISSUED", "DELIVERED"] as const;

export const TARGET_WORKING_DAYS: Record<Service, number> = {
  POLICE_CERT: 10,
  APOSTILLE: 7,
  FINGERPRINT: 3,
};

const AT_RISK_WORKING_DAYS = 2;

export type Timing = "LATE" | "AT_RISK" | "ON_TRACK" | "DELIVERED";

/** The parts of an order that change when it moves. */
export type Position = Pick<Order, "stage" | "stageSince" | "heldFrom" | "holdReason">;

export class RuleError extends Error {}

export const dueDate = (order: Pick<Order, "service" | "receivedOn">): IsoDate =>
  addWorkingDays(order.receivedOn, TARGET_WORKING_DAYS[order.service]);

export function timing(
  order: Pick<Order, "service" | "receivedOn" | "stage">,
  today: IsoDate,
): Timing {
  if (order.stage === "DELIVERED") return "DELIVERED";
  const due = dueDate(order);
  if (due < today) return "LATE";
  if (due <= addWorkingDays(today, AT_RISK_WORKING_DAYS)) return "AT_RISK";
  return "ON_TRACK";
}

/** The next step, or null if the order is delivered or on hold. */
export function nextStage(stage: Stage): Stage | null {
  if (stage === "ON_HOLD") return null;
  return STEPS[STEPS.indexOf(stage) + 1] ?? null;
}

/** Works out where an action leaves an order. Throws RuleError if it isn't allowed. */
export function applyAction(
  order: Position,
  action: Action,
  today: IsoDate,
  reason?: string,
): Position {
  switch (action) {
    case "ADVANCE": {
      if (order.stage === "ON_HOLD") throw new RuleError("Take the order off hold first.");
      const stage = nextStage(order.stage);
      if (!stage) throw new RuleError("This order has already been delivered.");
      return { stage, stageSince: today, heldFrom: null, holdReason: null };
    }
    case "HOLD": {
      if (order.stage === "ON_HOLD") throw new RuleError("This order is already on hold.");
      if (order.stage === "DELIVERED") {
        throw new RuleError("A delivered order can't be put on hold.");
      }
      const holdReason = reason?.trim();
      if (!holdReason) throw new RuleError("Give a reason for putting the order on hold.");
      return { stage: "ON_HOLD", stageSince: today, heldFrom: order.stage, holdReason };
    }
    case "RELEASE": {
      if (order.stage !== "ON_HOLD" || !order.heldFrom) {
        throw new RuleError("This order isn't on hold.");
      }
      return { stage: order.heldFrom, stageSince: today, heldFrom: null, holdReason: null };
    }
  }
}
