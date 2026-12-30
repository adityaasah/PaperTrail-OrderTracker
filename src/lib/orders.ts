import { z } from "zod";
import { Action, type Order, Stage } from "@/generated/prisma/client";
import { now, today } from "./clock";
import { db } from "./db";
import { applyAction, dueDate, timing } from "./order-rules";

export class NotFoundError extends Error {}
export class ConflictError extends Error {}

export const actionRequest = z.object({
  action: z.enum(Action),
  by: z.string().trim().min(1, "Enter your name.").max(100),
  // The stage the person saw when they clicked. It stops a double click, or two
  // people acting at once, from moving an order two steps.
  fromStage: z.enum(Stage),
  reason: z.string().max(500).optional(),
});

export type ActionRequest = z.infer<typeof actionRequest>;

/** Two open orders from one customer for the same service on the same day. */
const isPossibleDuplicate = (order: Order, all: Order[]) =>
  order.stage !== "DELIVERED" &&
  all.some(
    (other) =>
      other.id !== order.id &&
      other.stage !== "DELIVERED" &&
      other.email === order.email &&
      other.service === order.service &&
      other.receivedOn === order.receivedOn,
  );

/** Every order with its due date and timing. Soonest due first, delivered last. */
export async function listOrders() {
  const orders = await db.order.findMany({ orderBy: { reference: "asc" } });
  return orders
    .map((order) => ({
      ...order,
      due: dueDate(order),
      timing: timing(order, today()),
      possibleDuplicate: isPossibleDuplicate(order, orders),
    }))
    .sort(
      (a, b) =>
        Number(a.stage === "DELIVERED") - Number(b.stage === "DELIVERED") ||
        a.due.localeCompare(b.due),
    );
}

export type OrderSummary = Awaited<ReturnType<typeof listOrders>>[number];

export async function getOrder(reference: string) {
  const order = await db.order.findUnique({
    where: { reference },
    include: { history: { orderBy: { id: "desc" } } },
  });
  return order && { ...order, due: dueDate(order), timing: timing(order, today()) };
}

/** Applies an action and records it. Both are saved, or neither is. */
export async function changeOrder(reference: string, request: ActionRequest) {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { reference } });
    if (!order) throw new NotFoundError(`There is no order ${reference}.`);

    const alreadyMoved = new ConflictError(
      "Someone has already changed this order. Refresh the page and check it.",
    );
    if (order.stage !== request.fromStage) throw alreadyMoved;

    const position = applyAction(order, request.action, today(), request.reason);

    const updated = await tx.order.updateMany({
      where: { id: order.id, stage: request.fromStage },
      data: position,
    });
    if (updated.count === 0) throw alreadyMoved;

    await tx.historyEntry.create({
      data: {
        orderId: order.id,
        at: now(),
        by: request.by,
        action: request.action,
        fromStage: order.stage,
        toStage: position.stage,
        // Releasing clears the reason from the order, so keep it here.
        note: position.holdReason ?? order.holdReason,
      },
    });
    return tx.order.findUniqueOrThrow({ where: { id: order.id } });
  });
}
