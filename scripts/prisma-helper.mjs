import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const url = process.env.DATABASE_URL || "file:./dev.db";
const isPostgres = url.startsWith("postgres://") || url.startsWith("postgresql://");
const schema = isPostgres ? "prisma/schema.prisma" : "prisma/schema.sqlite.prisma";
const action = process.argv[2] || "generate";

let args = [];
if (action === "generate") {
  args = ["generate", "--schema", schema];
} else if (action === "migrate") {
  if (isPostgres) {
    args = ["migrate", "deploy", "--schema", schema];
  } else {
    // Apply checked-in SQL migration cleanly for SQLite without interactive prompts
    args = ["db", "execute", "--file", "prisma/migrations/20261227000000_init/migration.sql", "--schema", schema];
    const dbFile = url.replace(/^file:/, "");
    const resolvedDb = path.resolve(path.dirname(schema), dbFile);
    if (!fs.existsSync(resolvedDb)) {
      fs.mkdirSync(path.dirname(resolvedDb), { recursive: true });
    }
  }
} else {
  args = [action, "--schema", schema, ...process.argv.slice(3)];
}

console.log(`[prisma-helper] Using schema=${schema} (${isPostgres ? "PostgreSQL" : "SQLite"}) -> prisma ${args.join(" ")}`);
const res = spawnSync("npx", ["prisma", ...args], {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, DATABASE_URL: url },
});
process.exit(res.status ?? 0);
