import { StatusLookup } from "@/components/status-lookup";

export default function StatusPage() {
  return (
    <main className="narrow">
      <h1>Where is my order?</h1>
      <p>Enter your order reference and the email address you ordered with.</p>
      <StatusLookup />
    </main>
  );
}
