import type { z } from "zod";
import { RuleError } from "./order-rules";
import { ConflictError, NotFoundError } from "./orders";

export const errorResponse = (status: number, error: string) => Response.json({ error }, { status });

/** Reads a JSON body. Returns a 400 response if it doesn't match the schema. */
export async function readBody<T extends z.ZodType>(request: Request, schema: T) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (parsed.success) return { data: parsed.data };
  const issue = parsed.error.issues[0];
  const field = issue.path.join(".");
  return { response: errorResponse(400, field ? `${field}: ${issue.message}` : issue.message) };
}

export function toErrorResponse(error: unknown) {
  if (error instanceof NotFoundError) return errorResponse(404, error.message);
  if (error instanceof RuleError || error instanceof ConflictError) {
    return errorResponse(409, error.message);
  }
  console.error(error);
  return errorResponse(500, "Something went wrong. Please try again.");
}
