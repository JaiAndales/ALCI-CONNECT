import type { PoolClient } from "pg";

export async function generateStudentId(client: PoolClient, enrollmentYear: number): Promise<string> {
  const existing = await client.query(
    `SELECT COALESCE(MAX(
       NULLIF(split_part(student_id, '-', 3), '')::integer
     ), 0) AS max_number
     FROM students
     WHERE student_id LIKE $1`,
    [`ALCI-${enrollmentYear}-%`],
  );
  const maxExisting = Number(existing.rows[0].max_number);
  const result = await client.query(
    `INSERT INTO student_id_counters (enrollment_year, last_number)
     VALUES ($1, GREATEST($2, 0) + 1)
     ON CONFLICT (enrollment_year)
     DO UPDATE SET last_number = GREATEST(student_id_counters.last_number, $2) + 1
     RETURNING last_number`,
    [enrollmentYear, maxExisting],
  );
  const number = Number(result.rows[0].last_number);
  return `ALCI-${enrollmentYear}-${String(number).padStart(4, "0")}`;
}
