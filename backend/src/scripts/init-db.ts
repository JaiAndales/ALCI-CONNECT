import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { pool } from "../config/database";

dotenv.config();

async function initialize() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
  const sql = fs.readFileSync(path.join(__dirname, "../migrations/init.sql"), "utf8");
  await pool.query(sql);
  console.log("Database schema initialized successfully.");
  await pool.end();
}

initialize().catch((error) => {
  console.error("Database initialization failed:", error instanceof Error ? error.message : "Unknown error");
  process.exit(1);
});
