import { z } from "zod";
import { Service, Stage } from "@/generated/prisma/enums";
import { db } from "./db";
import { normaliseEmail } from "./normalise";

const orderSchema = z
  .object({
    reference: z.string().trim().min(1),
    customerName: z.string().trim().min(1),
    email: z.string().transform(normaliseEmail).pipe(z.email()),
    service: z.enum(Service),
    receivedOn: z.iso.date(),
    stage: z.enum(Stage),
    stageSince: z.iso.date(),
    neededBy: z.iso.date().nullable(),
    heldFrom: z.enum(Stage).nullable(),
    holdReason: z.string().trim().min(1).nullable(),
  })
  // A held order with no heldFrom could never be taken off hold, so refuse it.
  // A missing holdReason is allowed: it is a gap in old data the team can see.
  .refine((order) => (order.stage === "ON_HOLD") === (order.heldFrom !== null), {
    message: "heldFrom must be set for on-hold orders, and only for them",
  });

/** Replaces everything in the database with the given orders. */
export async function importOrders(data: unknown) {
  const orders = z.array(orderSchema).parse(data);
  await db.$transaction([
    db.historyEntry.deleteMany(),
    db.order.deleteMany(),
    db.order.createMany({ data: orders }),
  ]);
  return orders.length;
}
