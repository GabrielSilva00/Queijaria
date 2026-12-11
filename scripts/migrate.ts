import { readFile } from "node:fs/promises";
import { closeDatabase, migrate } from "../lib/db";

async function main() {
  await migrate(await readFile("db/001_initial.sql", "utf8"));
  console.log("Schema aplicado.");
}
main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(closeDatabase);
