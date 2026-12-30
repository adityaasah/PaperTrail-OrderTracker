"use client";

import { type FormEvent, useState } from "react";
import type { CustomerStatus } from "@/lib/customer-status";
import { formatDate } from "@/lib/labels";

export function StatusLookup() {
  const [status, setStatus] = useState<CustomerStatus | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function lookUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setLoading(true);
    setStatus(null);
    setError("");
    try {
      const response = await fetch("/api/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      });
      const body = await response.json();
      if (response.ok) setStatus(body);
      else setError(body.error);
    } catch {
      setError("We couldn't check your order just now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <form className="panel" onSubmit={lookUp}>
        <label>
          Order reference
          <input name="reference" placeholder="PT-1234" required />
        </label>
        <label>
          Email
          <input name="email" type="email" required />
        </label>
        <button disabled={loading}>Check my order</button>
      </form>
      <div aria-live="polite">
        {error && <p className="error">{error}</p>}
        {status && (
          <section>
            <h2>{status.headline}</h2>
            <p>{status.detail}</p>
            <p>
              {status.service}, order {status.reference}. Step {status.step} of {status.totalSteps}.
            </p>
            {status.expectedBy && <p>We aim to finish by {formatDate(status.expectedBy)}.</p>}
            {status.delayed && (
              <p>This is taking longer than we aimed for, and we're sorry about the wait.</p>
            )}
          </section>
        )}
      </div>
    </>
  );
}
