import { execSync } from "node:child_process";

/** Brings the test database up to date. It is separate from the one the app uses. */
export default function setup() {
  execSync("npx prisma migrate deploy", {
    env: { ...process.env, DATABASE_URL: "file:./test.db" },
    stdio: "pipe",
  });
}
