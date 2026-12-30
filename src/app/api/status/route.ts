import { findCustomerStatus, statusRequest } from "@/lib/customer-status";
import { errorResponse, readBody, toErrorResponse } from "@/lib/http";

// POST rather than GET, so the customer's email doesn't end up in URLs and logs.
export async function POST(request: Request) {
  const body = await readBody(request, statusRequest);
  if (body.response) return body.response;
  try {
    const status = await findCustomerStatus(body.data.reference, body.data.email);
    if (status) return Response.json(status);
    return errorResponse(404, "We couldn't find an order with that reference and email.");
  } catch (error) {
    return toErrorResponse(error);
  }
}
