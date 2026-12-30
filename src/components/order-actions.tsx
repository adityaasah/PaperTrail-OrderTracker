"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import type { Action, Stage } from "@/generated/prisma/enums";

const NAME_KEY = "papertrail-name";

type Props = { reference: string; stage: Stage; nextLabel: string | null };

export function OrderActions({ reference, stage, nextLabel }: Props) {
  const router = useRouter();
  const [by, setBy] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  // Stays true until the refreshed order is on screen, so nobody can act on the old one.
  const [refreshing, startRefresh] = useTransition();
  const saving = sending || refreshing;

  // Read after the first render, because localStorage doesn't exist on the server.
  useEffect(() => setBy(localStorage.getItem(NAME_KEY) ?? ""), []);

  async function send(action: Action) {
    if (!by.trim()) return setError("Enter your name first.");
    setSending(true);
    setError("");
    try {
      const response = await fetch(`/api/orders/${encodeURIComponent(reference)}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, by, fromStage: stage, reason }),
      });
      if (!response.ok) return setError((await response.json()).error);
      localStorage.setItem(NAME_KEY, by.trim());
      setReason("");
      startRefresh(() => router.refresh());
    } catch {
      setError("Couldn't reach the server. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="panel">
      <label>
        Your name
        <input value={by} onChange={(event) => setBy(event.target.value)} />
      </label>
      {stage === "ON_HOLD" ? (
        <button disabled={saving} onClick={() => send("RELEASE")}>
          Take off hold
        </button>
      ) : (
        <>
          <button disabled={saving} onClick={() => send("ADVANCE")}>
            Move to {nextLabel}
          </button>
          <label>
            Reason for hold
            <input value={reason} onChange={(event) => setReason(event.target.value)} />
          </label>
          <button disabled={saving} onClick={() => send("HOLD")}>
            Put on hold
          </button>
        </>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </div>
  );
}
