import { TIMING_LABELS } from "@/lib/labels";
import type { Timing } from "@/lib/order-rules";

export const TimingBadge = ({ timing }: { timing: Timing }) => (
  <span className={`badge ${timing.toLowerCase()}`}>{TIMING_LABELS[timing]}</span>
);
