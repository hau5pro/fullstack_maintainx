import { Database, open } from "sqlite";

import { initDb } from "./init";
import sqlite3 from "sqlite3";

let dboPromise: Promise<Database> | null = null;

export async function getConnection(): Promise<Database> {
  if (!dboPromise) {
    dboPromise = open({
      filename: ":memory:",
      driver: sqlite3.Database,
    }).then(async (dbo) => {
      await dbo.run("PRAGMA foreign_keys = ON;");
      return dbo;
    });
  }
  return dboPromise;
}

export const sql = async <T = any>(query: string, params: any[] = []): Promise<T[]> => {
  const dbo = await getConnection();
  try {
    const result = await dbo.all(query, params);
    return result as T[];
  } catch (e) {
    console.error("DB Error:", e);
    throw e;
  }
};

export async function safeFreshTestDb() {
  const dbo = await getConnection();
  await dbo.close();
  dboPromise = null;
  await initDb();
}
