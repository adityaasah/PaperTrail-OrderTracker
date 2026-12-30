import { db } from "@/lib/db";
import { importOrders } from "@/lib/import-orders";
import orders from "./orders.json";

// Runs before every `npm run dev`, so it must not wipe changes made in the app.
async function main() {
  const reset = process.argv.includes("--reset");
  const existing = await db.order.count();
  if (existing > 0 && !reset) {
    console.log(`Database already has ${existing} orders, leaving them as they are.`);
    return;
  }
  console.log(`Loaded ${await importOrders(orders)} orders.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
