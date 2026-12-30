import { beforeEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/orders/[reference]/actions/route";
import { db } from "@/lib/db";
import { importOrders } from "@/lib/import-orders";
import orders from "../prisma/orders.json";

beforeEach(async () => {
  await importOrders(orders);
});

async function send(reference: string, body: unknown) {
  const response = await POST(
    new Request("http://test", { method: "POST", body: JSON.stringify(body) }),
    { params: Promise.resolve({ reference }) },
  );
  return { status: response.status, body: await response.json() };
}

const load = (reference: string) =>
  db.order.findUniqueOrThrow({ where: { reference }, include: { history: true } });

describe("POST /api/orders/:reference/actions", () => {
  it("moves an order one stage and records who did it", async () => {
    const result = await send("PT-1003", { action: "ADVANCE", by: " Ravi ", fromStage: "RECEIVED" });
    expect(result.status).toBe(200);

    const order = await load("PT-1003");
    expect(order).toMatchObject({ stage: "DOCS_CHECKED", stageSince: "2027-01-11" });
    expect(order.history).toMatchObject([
      { by: "Ravi", action: "ADVANCE", fromStage: "RECEIVED", toStage: "DOCS_CHECKED" },
    ]);
  });

  it("keeps the old hold reason in the history when a hold ends", async () => {
    await send("PT-1004", { action: "RELEASE", by: "Ravi", fromStage: "ON_HOLD" });
    const order = await load("PT-1004");
    expect(order).toMatchObject({ stage: "RECEIVED", heldFrom: null, holdReason: null });
    expect(order.history[0].note).toBe("Passport scan unreadable");
  });

  it("only applies one of two identical requests sent together", async () => {
    const request = { action: "ADVANCE", by: "Ravi", fromStage: "RECEIVED" };
    const results = await Promise.all([send("PT-1003", request), send("PT-1003", request)]);
    expect(results.map((result) => result.status).sort()).toEqual([200, 409]);

    const order = await load("PT-1003");
    expect(order.stage).toBe("DOCS_CHECKED");
    expect(order.history).toHaveLength(1);
  });

  it.each([
    ["moving a delivered order", "PT-1005", { action: "ADVANCE", fromStage: "DELIVERED" }, 409],
    ["holding a delivered order", "PT-1005", { action: "HOLD", fromStage: "DELIVERED", reason: "x" }, 409],
    ["moving an order that is on hold", "PT-1004", { action: "ADVANCE", fromStage: "ON_HOLD" }, 409],
    ["holding without a reason", "PT-1003", { action: "HOLD", fromStage: "RECEIVED", reason: " " }, 409],
    ["releasing an order that isn't held", "PT-1003", { action: "RELEASE", fromStage: "RECEIVED" }, 409],
    ["acting on an out-of-date page", "PT-1003", { action: "ADVANCE", fromStage: "SUBMITTED" }, 409],
    ["an unknown action", "PT-1003", { action: "DELIVER", fromStage: "RECEIVED" }, 400],
    ["a blank name", "PT-1003", { action: "ADVANCE", fromStage: "RECEIVED", by: " " }, 400],
  ])("rejects %s and changes nothing", async (_name, reference, body, status) => {
    const before = await load(reference);
    expect((await send(reference, { by: "Ravi", ...body })).status).toBe(status);
    expect(await load(reference)).toEqual(before);
  });

  it("returns 404 for an unknown order", async () => {
    const body = { action: "ADVANCE", by: "Ravi", fromStage: "RECEIVED" };
    expect((await send("PT-9999", body)).status).toBe(404);
  });
});
