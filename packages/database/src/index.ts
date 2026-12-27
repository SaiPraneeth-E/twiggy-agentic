import path from "node:path";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

// Resolve SQLite path cleanly when running from workspace subdirectories
if (process.env.DATABASE_URL?.startsWith("file:./")) {
  // Prisma resolves relative file: URLs relative to the schema directory (prisma/)
  // Leave as-is so prisma/dev.db is shared consistently across root, apps/api, and scripts.
}

const globalForPrisma = globalThis as unknown as {
  __twiggyPrisma?: PrismaClient;
};

export const prisma: PrismaClient =
  globalForPrisma.__twiggyPrisma ??
  new PrismaClient({
    log: process.env.DEBUG_SQL === "true" ? ["query", "error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.__twiggyPrisma = prisma;
}

export * from "@prisma/client";
