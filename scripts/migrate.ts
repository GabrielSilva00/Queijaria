import { closeDatabase } from "../lib/db";
import { applySchema } from "./schema";

async function main() {
  await applySchema();
  console.log("Schema aplicado.");
}
main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(closeDatabase);
