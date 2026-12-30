import Link from "next/link";
import type { ReactNode } from "react";
import { today } from "@/lib/clock";
import { formatDate } from "@/lib/labels";

export default function TeamLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="bar">
        <strong>PaperTrail</strong>
        <nav>
          <Link href="/">Orders</Link>
          <Link href="/today">Today's 10</Link>
        </nav>
        <span className="muted">Today is {formatDate(today())}</span>
      </header>
      <main>{children}</main>
    </>
  );
}
