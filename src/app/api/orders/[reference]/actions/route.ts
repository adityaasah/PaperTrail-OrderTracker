import { readBody, toErrorResponse } from "@/lib/http";
import { actionRequest, changeOrder } from "@/lib/orders";

type Context = { params: Promise<{ reference: string }> };

export async function POST(request: Request, { params }: Context) {
  const body = await readBody(request, actionRequest);
  if (body.response) return body.response;
  try {
    return Response.json(await changeOrder((await params).reference, body.data));
  } catch (error) {
    return toErrorResponse(error);
  }
}
