import { PGlite } from "@electric-sql/pglite";
import { Pool, type PoolClient } from "pg";

export interface Database {
  query<Row extends object>(sql: string, params?: unknown[]): Promise<{ rows: Row[] }>;
}

type GlobalDatabase = typeof globalThis & { dalbelloPool?: Pool; dalbelloLocal?: PGlite };
const globalDatabase = globalThis as GlobalDatabase;

function connect() {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (connectionString) {
    return globalDatabase.dalbelloPool ??= new Pool({ connectionString, max: 5 });
  }
  if (process.env.LOCAL_DATABASE_PATH && process.env.NODE_ENV !== "production" && !process.env.VERCEL) {
    return globalDatabase.dalbelloLocal ??= new PGlite(process.env.LOCAL_DATABASE_PATH);
  }
  throw new Error("Configure DATABASE_URL ou LOCAL_DATABASE_PATH para desenvolvimento.");
}

function postgres(client: Pool | PoolClient): Database {
  return { query: (sql, params) => client.query(sql, params) };
}

export function database(): Database {
  const connection = connect();
  return connection instanceof Pool ? postgres(connection) : connection;
}

export async function transaction<T>(work: (db: Database) => Promise<T>) {
  const connection = connect();
  if (!(connection instanceof Pool)) return connection.transaction(work);

  const client = await connection.connect();
  try {
    await client.query("BEGIN");
    const result = await work(postgres(client));
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function migrate(sql: string) {
  const connection = connect();
  if (connection instanceof Pool) await connection.query(sql);
  else await connection.exec(sql);
}

export async function closeDatabase() {
  await globalDatabase.dalbelloPool?.end();
  await globalDatabase.dalbelloLocal?.close();
  delete globalDatabase.dalbelloPool;
  delete globalDatabase.dalbelloLocal;
}
