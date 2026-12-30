import Link from "next/link";
import { today } from "@/lib/clock";
import { pickOrders, PICKS_PER_DAY } from "@/lib/daily-picks";
import { SERVICE_LABELS, STAGE_LABELS } from "@/lib/labels";
import { listOrders } from "@/lib/orders";

export const dynamic = "force-dynamic";

export default async function TodayPage() {
  const orders = await listOrders();
  const picks = pickOrders(orders, today());
  const open = orders.filter((order) => order.stage !== "DELIVERED").length;

  return (
    <>
      <h1>Today's {PICKS_PER_DAY}</h1>
      <p>
        {picks.length} of {open} open orders. Orders we can move forward come first, then orders
        waiting on someone else. Each group starts with the earliest deadline.
      </p>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Order</th>
            <th>Do this</th>
            <th>Why now</th>
            <th>Service</th>
            <th>Stage</th>
          </tr>
        </thead>
        <tbody>
          {picks.map(({ order, task, reason, ourMove }, index) => (
            <tr key={order.id}>
              <td>{index + 1}</td>
              <td>
                <Link href={`/orders/${order.reference}`}>{order.reference}</Link>
                <div>{order.customerName}</div>
                {order.possibleDuplicate && <div className="note">Possible duplicate</div>}
              </td>
              <td>
                {task}
                {!ourMove && <div className="note">Waiting on someone else</div>}
              </td>
              <td>{reason}</td>
              <td>{SERVICE_LABELS[order.service]}</td>
              <td>
                {STAGE_LABELS[order.stage]}
                {order.stage === "ON_HOLD" && (
                  <div className="note">{order.holdReason ?? "No reason recorded"}</div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
