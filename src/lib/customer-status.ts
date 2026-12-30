import { z } from "zod";
import type { Order, Stage } from "@/generated/prisma/client";
import { today } from "./clock";
import { db } from "./db";
import { SERVICE_LABELS } from "./labels";
import { normaliseEmail, normaliseReference } from "./normalise";
import { dueDate, STEPS } from "./order-rules";
import type { IsoDate } from "./working-days";

export const statusRequest = z.object({
  reference: z.string().min(1).max(50),
  email: z.string().min(1).max(200),
});

/** Everything the customer page receives. Anything not listed here stays private. */
export type CustomerStatus = {
  reference: string;
  service: string;
  headline: string;
  detail: string;
  step: number;
  totalSteps: number;
  expectedBy: IsoDate | null;
  delayed: boolean;
};

const MESSAGES: Record<Stage, { headline: string; detail: string }> = {
  RECEIVED: {
    headline: "We have your order",
    detail: "Next, we'll check that your documents are complete.",
  },
  DOCS_CHECKED: {
    headline: "Your documents are checked",
    detail: "Next, we'll send your application to the issuing authority.",
  },
  SUBMITTED: {
    headline: "Your application is with the issuing authority",
    detail: "We're waiting for them to issue your document.",
  },
  ISSUED: {
    headline: "Your document is ready",
    detail: "Next, we'll send it to you.",
  },
  DELIVERED: {
    headline: "Your document has been delivered",
    detail: "Your order is complete.",
  },
  ON_HOLD: {
    headline: "Your order is paused",
    detail: "Something needs sorting out before we can continue. Contact us and we'll explain.",
  },
};

export function toCustomerStatus(order: Order, currentDate: IsoDate): CustomerStatus {
  const step = STEPS.findIndex((stage) => stage === (order.heldFrom ?? order.stage)) + 1;
  const due = dueDate(order);
  const open = order.stage !== "DELIVERED";
  const delayed = open && due < currentDate;
  // A paused order may well miss its date, so don't promise one.
  const canPromiseDate = open && !delayed && order.stage !== "ON_HOLD";
  return {
    reference: order.reference,
    service: SERVICE_LABELS[order.service],
    ...MESSAGES[order.stage],
    step,
    totalSteps: STEPS.length,
    expectedBy: canPromiseDate ? due : null,
    delayed,
  };
}

/** Returns null whether the reference or the email is wrong, so neither can be guessed. */
export async function findCustomerStatus(reference: string, email: string) {
  const order = await db.order.findFirst({
    where: { reference: normaliseReference(reference), email: normaliseEmail(email) },
  });
  return order && toCustomerStatus(order, today());
}
