import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@/generated/prisma/client";
import { DATABASE_URL } from "./config";

function createClient() {
  return new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: DATABASE_URL }) });
}

// Next.js reloads modules during development. Keeping the client on globalThis
// stops every reload from opening another database connection.
const globals = globalThis as unknown as { prisma?: PrismaClient };

export const db = globals.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globals.prisma = db;
