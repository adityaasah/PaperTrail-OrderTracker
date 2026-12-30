import { listOrders } from "@/lib/orders";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await listOrders());
}
