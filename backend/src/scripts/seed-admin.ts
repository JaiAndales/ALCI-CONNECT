import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import { pool } from "../config/database";

dotenv.config();

async function seed() {
  const { ADMIN_NAME, ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_NAME || !ADMIN_USERNAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error("ADMIN_NAME, ADMIN_USERNAME, ADMIN_EMAIL, and ADMIN_PASSWORD are required");
  }
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  await pool.query(
    `INSERT INTO admin_users (full_name, username, email, password_hash, role, is_active)
     VALUES ($1, $2, $3, $4, 'Administrator', TRUE)
     ON CONFLICT (username) DO UPDATE SET
       full_name = EXCLUDED.full_name,
       email = EXCLUDED.email,
       password_hash = EXCLUDED.password_hash,
       is_active = TRUE,
       updated_at = NOW()`,
    [ADMIN_NAME, ADMIN_USERNAME, ADMIN_EMAIL, passwordHash],
  );
  console.log("Initial administrator seeded successfully.");
  await pool.end();
}

seed().catch((error) => {
  console.error("Admin seed failed:", error instanceof Error ? error.message : "Unknown error");
  process.exit(1);
});
