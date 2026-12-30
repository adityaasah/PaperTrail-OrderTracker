import type { Action, Service, Stage } from "@/generated/prisma/client";
import type { Timing } from "./order-rules";
import type { IsoDate } from "./working-days";

export const STAGE_LABELS: Record<Stage, string> = {
  RECEIVED: "Received",
  DOCS_CHECKED: "Documents checked",
  SUBMITTED: "Submitted",
  ISSUED: "Issued",
  DELIVERED: "Delivered",
  ON_HOLD: "On hold",
};

export const SERVICE_LABELS: Record<Service, string> = {
  POLICE_CERT: "Police certificate",
  APOSTILLE: "Apostille",
  FINGERPRINT: "Fingerprinting",
};

export const TIMING_LABELS: Record<Timing, string> = {
  LATE: "Late",
  AT_RISK: "At risk",
  ON_TRACK: "On track",
  DELIVERED: "Delivered",
};

export const ACTION_LABELS: Record<Action, string> = {
  ADVANCE: "Moved to next stage",
  HOLD: "Put on hold",
  RELEASE: "Taken off hold",
};

export const formatDate = (date: IsoDate) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
