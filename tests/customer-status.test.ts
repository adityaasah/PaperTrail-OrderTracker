import { beforeEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/status/route";
import { importOrders } from "@/lib/import-orders";
import orders from "../prisma/orders.json";

beforeEach(async () => {
  await importOrders(orders);
});

async function lookUp(reference: string, email: string) {
  const response = await POST(
    new Request("http://test", { method: "POST", body: JSON.stringify({ reference, email }) }),
  );
  return { status: response.status, body: await response.json() };
}

describe("POST /api/status", () => {
  it("ignores capitals and spaces, in our data as well as in what is typed", async () => {
    const result = await lookUp(" pt-1003 ", "mei.tanaka@example.com");
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ step: 1, expectedBy: "2027-01-12", delayed: false });
  });

  it("gives the same answer for a wrong email and an unknown reference", async () => {
    const wrongEmail = await lookUp("PT-1003", "someone@example.com");
    const unknownReference = await lookUp("PT-9999", "mei.tanaka@example.com");
    expect(wrongEmail.status).toBe(404);
    expect(wrongEmail).toEqual(unknownReference);
  });

  it("never sends internal details such as the hold reason", async () => {
    const { body } = await lookUp("PT-1004", "lucas.pereira@example.com");
    expect(Object.keys(body).sort()).toEqual([
      "delayed",
      "detail",
      "expectedBy",
      "headline",
      "reference",
      "service",
      "step",
      "totalSteps",
    ]);
    expect(JSON.stringify(body)).not.toContain("Passport");
  });

  it("doesn't promise a date for late or paused orders", async () => {
    const late = await lookUp("PT-1001", "asha.menon@example.com");
    expect(late.body).toMatchObject({ expectedBy: null, delayed: true });
    const paused = await lookUp("PT-1004", "lucas.pereira@example.com");
    expect(paused.body).toMatchObject({ expectedBy: null, delayed: false, step: 1 });
  });
});
