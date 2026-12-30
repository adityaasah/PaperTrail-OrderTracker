import { notFound } from "next/navigation";
import { TimingBadge } from "@/components/badges";
import { OrderActions } from "@/components/order-actions";
import { ACTION_LABELS, formatDate, SERVICE_LABELS, STAGE_LABELS } from "@/lib/labels";
import { nextStage } from "@/lib/order-rules";
import { getOrder } from "@/lib/orders";

type Props = { params: Promise<{ reference: string }> };

export default async function OrderPage({ params }: Props) {
  const order = await getOrder((await params).reference);
  if (!order) notFound();
  const next = nextStage(order.stage);

  return (
    <>
      <h1>
        {order.reference} <TimingBadge timing={order.timing} />
      </h1>
      <dl>
        <dt>Customer</dt>
        <dd>
          {order.customerName}, {order.email}
        </dd>
        <dt>Service</dt>
        <dd>{SERVICE_LABELS[order.service]}</dd>
        <dt>Stage</dt>
        <dd>
          {STAGE_LABELS[order.stage]} since {formatDate(order.stageSince)}
        </dd>
        {order.heldFrom && (
          <>
            <dt>Held from</dt>
            <dd>{STAGE_LABELS[order.heldFrom]}</dd>
            <dt>Hold reason</dt>
            <dd>{order.holdReason ?? "No reason recorded"}</dd>
          </>
        )}
        <dt>Received</dt>
        <dd>{formatDate(order.receivedOn)}</dd>
        <dt>Due</dt>
        <dd>{formatDate(order.due)}</dd>
        <dt>Customer needs it by</dt>
        <dd>{order.neededBy ? formatDate(order.neededBy) : "Not given"}</dd>
      </dl>

      <h2>Update this order</h2>
      {order.stage === "DELIVERED" ? (
        <p>This order has been delivered, so there is nothing left to do.</p>
      ) : (
        <OrderActions
          key={order.stage}
          reference={order.reference}
          stage={order.stage}
          nextLabel={next && STAGE_LABELS[next]}
        />
      )}

      <h2>History</h2>
      {order.history.length === 0 ? (
        <p className="muted">No changes have been made in this app yet.</p>
      ) : (
        <ul className="history">
          {order.history.map((entry) => (
            <li key={entry.id}>
              <strong>{ACTION_LABELS[entry.action]}</strong>: {STAGE_LABELS[entry.fromStage]} to{" "}
              {STAGE_LABELS[entry.toStage]}
              {entry.note && <div>Hold reason: {entry.note}</div>}
              <div className="muted">
                {entry.by},{" "}
                {entry.at.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
