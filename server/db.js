import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { SCHEMA } from "./schema.js";

const DEFAULT_DB = path.resolve(process.cwd(), "data", "teammate.sqlite");

export function openDatabase(dbPath = process.env.DB_PATH || DEFAULT_DB) {
  if (dbPath !== ":memory:") {
    mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  if (dbPath !== ":memory:") db.exec("PRAGMA journal_mode = WAL;");
  db.exec(SCHEMA);
  return db;
}

export function isSeeded(db) {
  const row = db.prepare("SELECT COUNT(*) AS count FROM users").get();
  return Number(row.count) > 0;
}
