import { readdir, readFile } from "node:fs/promises";
import { migrate } from "../lib/db";

export async function applySchema() {
  const names = (await readdir("db")).filter((name) => /^\d+_.+\.sql$/.test(name)).sort();
  const files = await Promise.all(names.map((name) => readFile("db/" + name, "utf8")));
  await migrate(["BEGIN;", ...files, "COMMIT;"].join("\n"));
}
