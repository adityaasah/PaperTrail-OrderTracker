import Link from "next/link";
import { TimingBadge } from "@/components/badges";
import { Stage } from "@/generated/prisma/enums";
import { formatDate, SERVICE_LABELS, STAGE_LABELS } from "@/lib/labels";
import type { Timing } from "@/lib/order-rules";
import { listOrders } from "@/lib/orders";

const TIMING_FILTERS: Record<string, { label: string; matches: Timing[] }> = {
  late: { label: "Late", matches: ["LATE"] },
  "at-risk": { label: "At risk", matches: ["AT_RISK"] },
  "late-or-at-risk": { label: "Late or at risk", matches: ["LATE", "AT_RISK"] },
};

type Props = { searchParams: Promise<{ stage?: string; timing?: string }> };

export default async function OrdersPage({ searchParams }: Props) {
  const { stage = "", timing = "" } = await searchParams;
  const timingFilter = TIMING_FILTERS[timing];
  const all = await listOrders();
  const orders = all.filter(
    (order) =>
      (!stage || order.stage === stage) &&
      (!timingFilter || timingFilter.matches.includes(order.timing)),
  );

  return (
    <>
      <h1>Orders</h1>
      <form className="filters">
        <label>
          Stage
          <select name="stage" defaultValue={stage}>
            <option value="">All stages</option>
            {Object.values(Stage).map((value) => (
              <option key={value} value={value}>
                {STAGE_LABELS[value]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Timing
          <select name="timing" defaultValue={timing}>
            <option value="">Any</option>
            {Object.entries(TIMING_FILTERS).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button>Filter</button>
        <Link href="/">Clear</Link>
      </form>
      <p className="muted">
        Showing {orders.length} of {all.length} orders
      </p>
      <table>
        <thead>
          <tr>
            <th>Order</th>
            <th>Customer</th>
            <th>Service</th>
            <th>Stage</th>
            <th>Due</th>
            <th>Timing</th>
            <th>Customer needs it by</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id}>
              <td>
                <Link href={`/orders/${order.reference}`}>{order.reference}</Link>
                {order.possibleDuplicate && <div className="note">Possible duplicate</div>}
              </td>
              <td>{order.customerName}</td>
              <td>{SERVICE_LABELS[order.service]}</td>
              <td>
                {STAGE_LABELS[order.stage]}
                {order.stage === "ON_HOLD" && (
                  <div className="note">{order.holdReason ?? "No reason recorded"}</div>
                )}
              </td>
              <td>{formatDate(order.due)}</td>
              <td>
                <TimingBadge timing={order.timing} />
              </td>
              <td>
                {order.neededBy ? formatDate(order.neededBy) : "Not given"}
                {order.neededBy && order.stage !== "DELIVERED" && order.neededBy < order.due && (
                  <div className="note">Before our due date</div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
