import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import * as XLSX from "xlsx";
import { pool } from "../config/database";
import { requireAuth } from "../middleware/auth";
import { generateStudentId } from "../services/student-id.service";
import { createQrImage, createQrToken, decryptQrToken, encryptQrToken, hashQrToken } from "../services/qr.service";

export const studentsRouter = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_request, file, callback) => {
    const allowed = /\.(xlsx|xls|csv)$/i.test(file.originalname);
    if (allowed) callback(null, true);
    else callback(null, false);
  },
});

const enrollmentStatuses = ["Active", "Graduated", "Transferred", "Withdrawn", "Archived"] as const;
const studentSchema = z.object({
  firstName: z.string().trim().min(1),
  middleName: z.string().trim().optional(),
  lastName: z.string().trim().min(1),
  suffix: z.string().trim().optional(),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  gender: z.enum(["Male", "Female", "Other"]),
  gradeLevel: z.string().trim().min(1),
  section: z.string().trim().min(1),
  schoolYear: z.string().regex(/^\d{4}-\d{4}$/),
  parentGuardianName: z.string().trim().min(1),
  parentGuardianPhone: z.string().trim().regex(/^\+?[0-9 ()-]{7,20}$/),
  photoUrl: z.string().url().optional().or(z.literal("")),
  address: z.string().trim().optional(),
});

const editStudentSchema = z.object({
  firstName: z.string().trim().min(1).optional(),
  middleName: z.string().trim().optional(),
  lastName: z.string().trim().min(1).optional(),
  suffix: z.string().trim().optional(),
  fullName: z.string().trim().min(1).optional(),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  gender: z.enum(["Male", "Female", "Other"]).optional(),
  sex: z.enum(["Male", "Female", "Other"]).optional(),
  gradeLevel: z.string().trim().min(1).optional(),
  section: z.string().trim().min(1).optional(),
  parentGuardianName: z.string().trim().min(1).optional(),
  parentGuardianPhone: z.string().trim().regex(/^\+?[0-9 ()-]{7,20}$/).optional(),
  address: z.string().trim().optional(),
  status: z.enum(enrollmentStatuses).optional(),
  photoUrl: z.string().url().optional().or(z.literal("")),
});

function yearFromSchoolYear(value: string): number {
  return Number(value.split("-")[1]);
}

async function findOrCreateSchoolYear(client: Parameters<typeof generateStudentId>[0], name: string) {
  const [startYear, endYear] = name.split("-").map(Number);
  const existing = await client.query("SELECT id FROM school_years WHERE school_year_name = $1", [name]);
  if (existing.rows[0]) return existing.rows[0].id;
  const startDate = `${startYear}-06-15`;
  const endDate = `${endYear}-03-31`;
  const result = await client.query(
    `INSERT INTO school_years (school_year_name, start_date, end_date, is_active)
     VALUES ($1, $2, $3, TRUE)
     ON CONFLICT (school_year_name) DO UPDATE SET is_active = TRUE
     RETURNING id`,
    [name, startDate, endDate],
  );
  await client.query("UPDATE school_years SET is_active = FALSE WHERE school_year_name <> $1", [name]);
  return result.rows[0].id;
}

studentsRouter.use(requireAuth);

studentsRouter.get("/", async (request, response) => {
  try {
    const search = String(request.query.search ?? "").trim();
    const status = String(request.query.status ?? "").trim();
    const params: unknown[] = [];
    const conditions: string[] = [];
    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(s.first_name ILIKE $${params.length} OR s.last_name ILIKE $${params.length} OR s.student_id ILIKE $${params.length})`);
    }
    if (status && enrollmentStatuses.includes(status as typeof enrollmentStatuses[number])) {
      params.push(status);
      conditions.push(`s.enrollment_status = $${params.length}`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const result = await pool.query(
      `SELECT s.*, e.grade_level, e.section, y.school_year_name
       FROM students s
       LEFT JOIN LATERAL (
         SELECT e.* FROM student_enrollments e
         WHERE e.student_id = s.id
         ORDER BY e.created_at DESC LIMIT 1
       ) e ON TRUE
       LEFT JOIN school_years y ON y.id = e.school_year_id
       ${where}
       ORDER BY s.created_at DESC`,
      params,
    );
    response.json({ success: true, data: result.rows });
  } catch {
    response.status(500).json({ success: false, message: "Unable to load students" });
  }
});

studentsRouter.post("/", async (request, response) => {
  const parsed = studentSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ success: false, message: "Invalid student information", errors: parsed.error.flatten().fieldErrors });
    return;
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const schoolYearId = await findOrCreateSchoolYear(client, parsed.data.schoolYear);
    const studentId = await generateStudentId(client, yearFromSchoolYear(parsed.data.schoolYear));
    const token = createQrToken();
    const qrHash = hashQrToken(token);
    const qrImage = await createQrImage(token);
    const studentResult = await client.query(
      `INSERT INTO students
       (student_id, first_name, middle_name, last_name, suffix, date_of_birth, gender, parent_guardian_name, parent_guardian_phone, photo_url, enrollment_status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'Active')
       RETURNING *`,
      [studentId, parsed.data.firstName, parsed.data.middleName ?? null, parsed.data.lastName, parsed.data.suffix ?? null,
       parsed.data.dateOfBirth, parsed.data.gender, parsed.data.parentGuardianName, parsed.data.parentGuardianPhone,
       parsed.data.photoUrl || null],
    );
    const student = studentResult.rows[0];
    await client.query(
      `INSERT INTO student_enrollments (student_id, school_year_id, grade_level, section, enrollment_status)
       VALUES ($1,$2,$3,$4,'Active')`,
      [student.id, schoolYearId, parsed.data.gradeLevel, parsed.data.section],
    );
    await client.query(
      "INSERT INTO student_qr_codes (student_id, qr_token_hash, qr_token_encrypted, is_active) VALUES ($1,$2,$3,TRUE)",
      [student.id, qrHash, encryptQrToken(token)],
    );
    await client.query("COMMIT");
    response.status(201).json({ success: true, message: `Student ${studentId} created successfully`, data: student, qrImage });
  } catch (error) {
    await client.query("ROLLBACK");
    response.status(500).json({ success: false, message: "Unable to create student" });
  } finally {
    client.release();
  }
});

studentsRouter.get("/:id", async (request, response) => {
  try {
    const studentResult = await pool.query(
      `SELECT id, student_id, first_name, middle_name, last_name, suffix,
              date_of_birth::text AS date_of_birth, gender, parent_guardian_name,
              parent_guardian_phone, photo_url, address, enrollment_status, created_at, updated_at
       FROM students
       WHERE id::text=$1 OR student_id=$1`,
      [request.params.id],
    );
    const student = studentResult.rows[0];
    if (!student) {
      response.status(404).json({ success: false, message: "Student not found" });
      return;
    }
    const [enrollment, qr, attendance] = await Promise.all([
      pool.query(`SELECT e.*, y.school_year_name FROM student_enrollments e JOIN school_years y ON y.id=e.school_year_id WHERE e.student_id=$1 ORDER BY e.created_at DESC LIMIT 1`, [student.id]),
      pool.query("SELECT id, is_active, generated_at, deactivated_at FROM student_qr_codes WHERE student_id=$1 ORDER BY generated_at DESC LIMIT 1", [student.id]),
      pool.query("SELECT id, student_id, school_year_id, attendance_date::text AS attendance_date, time_in, time_out, attendance_status, created_at, updated_at FROM attendance_records WHERE student_id=$1 ORDER BY attendance_date DESC LIMIT 20", [student.id]),
    ]);
    response.json({ success: true, data: { ...student, enrollment: enrollment.rows[0] ?? null, qr: qr.rows[0] ?? null, attendance: attendance.rows } });
  } catch {
    response.status(500).json({ success: false, message: "Unable to load student" });
  }
});

studentsRouter.put("/:id", async (request, response) => {
  const parsed = editStudentSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ success: false, message: "Invalid update information", errors: parsed.error.flatten().fieldErrors });
    return;
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const fields = parsed.data;
    const found = await client.query("SELECT id FROM students WHERE id::text=$1 OR student_id=$1", [request.params.id]);
    if (!found.rows[0]) {
      await client.query("ROLLBACK");
      response.status(404).json({ success: false, message: "Student not found" });
      return;
    }
    const studentId = found.rows[0].id;

    let firstName = fields.firstName;
    let middleName = fields.middleName;
    let lastName = fields.lastName;
    let suffix = fields.suffix;
    if (fields.fullName) {
      const nameParts = fields.fullName.trim().split(/\s+/);
      firstName = nameParts.shift() ?? firstName;
      lastName = nameParts.pop() ?? lastName;
      middleName = nameParts.join(" ") || "";
    }

    const result = await client.query(
      `UPDATE students SET
       first_name=COALESCE($2,first_name), middle_name=COALESCE($3,middle_name), last_name=COALESCE($4,last_name),
       suffix=COALESCE($5,suffix), date_of_birth=COALESCE($6,date_of_birth), gender=COALESCE($7,gender),
       parent_guardian_name=COALESCE($8,parent_guardian_name), parent_guardian_phone=COALESCE($9,parent_guardian_phone),
       photo_url=COALESCE($10,photo_url), address=COALESCE($11,address), enrollment_status=COALESCE($12,enrollment_status), updated_at=NOW()
       WHERE id=$1 RETURNING *`,
      [studentId, firstName ?? null, middleName ?? null, lastName ?? null, suffix ?? null,
       fields.dateOfBirth ?? null, fields.sex ?? fields.gender ?? null, fields.parentGuardianName ?? null,
       fields.parentGuardianPhone ?? null, fields.photoUrl ?? null, fields.address ?? null, fields.status ?? null],
    );

    if (fields.gradeLevel || fields.section) {
      await client.query(
        `UPDATE student_enrollments
         SET grade_level=COALESCE($2,grade_level),
             section=COALESCE($3,section),
             enrollment_status=COALESCE($4,enrollment_status),
             updated_at=NOW()
         WHERE id=(
           SELECT id FROM student_enrollments
           WHERE student_id=$1
           ORDER BY created_at DESC
           LIMIT 1
         )`,
        [studentId, fields.gradeLevel ?? null, fields.section ?? null, fields.status ?? null],
      );
    }

    if (fields.status && fields.status !== "Active") {
      await client.query(
        "UPDATE student_qr_codes SET is_active=FALSE, deactivated_at=NOW() WHERE student_id=$1 AND is_active=TRUE",
        [studentId],
      );
    }
    if (fields.status === "Active") {
      const activeQr = await client.query(
        "SELECT count(*)::int AS count FROM student_qr_codes WHERE student_id=$1 AND is_active=TRUE",
        [studentId],
      );
      if (Number(activeQr.rows[0].count) === 0) {
        const token = createQrToken();
        await client.query(
          "INSERT INTO student_qr_codes (student_id,qr_token_hash,qr_token_encrypted,is_active) VALUES ($1,$2,$3,TRUE)",
          [studentId, hashQrToken(token), encryptQrToken(token)],
        );
      }
    }

    await client.query("COMMIT");
    response.json({ success: true, message: "Student information updated successfully", data: result.rows[0] });
  } catch {
    await client.query("ROLLBACK");
    response.status(500).json({ success: false, message: "Unable to update student" });
  } finally {
    client.release();
  }
});

studentsRouter.patch("/:id/status", async (request, response) => {
  const parsed = z.object({ status: z.enum(enrollmentStatuses), reactivate: z.boolean().optional() }).safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ success: false, message: "Invalid enrollment status" });
    return;
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const student = await client.query("SELECT id FROM students WHERE id::text=$1 OR student_id=$1", [request.params.id]);
    if (!student.rows[0]) {
      await client.query("ROLLBACK");
      response.status(404).json({ success: false, message: "Student not found" });
      return;
    }
    const studentId = student.rows[0].id;
    await client.query("UPDATE students SET enrollment_status=$2, updated_at=NOW() WHERE id=$1", [studentId, parsed.data.status]);
    await client.query("UPDATE student_enrollments SET enrollment_status=$2, updated_at=NOW() WHERE student_id=$1", [studentId, parsed.data.status]);
    if (parsed.data.status !== "Active") {
      await client.query("UPDATE student_qr_codes SET is_active=FALSE, deactivated_at=NOW() WHERE student_id=$1 AND is_active=TRUE", [studentId]);
    } else if (!parsed.data.reactivate) {
      await client.query("ROLLBACK");
      response.status(400).json({ success: false, message: "Reactivation requires explicit authorization" });
      return;
    } else {
      const activeCount = await client.query("SELECT count(*)::int AS count FROM student_qr_codes WHERE student_id=$1 AND is_active=TRUE", [studentId]);
      if (Number(activeCount.rows[0].count) === 0) {
        const token = createQrToken();
        await client.query("INSERT INTO student_qr_codes (student_id,qr_token_hash,qr_token_encrypted,is_active) VALUES ($1,$2,$3,TRUE)", [studentId, hashQrToken(token), encryptQrToken(token)]);
      }
    }
    await client.query("COMMIT");
    response.json({ success: true, message: "Student status updated" });
  } catch {
    await client.query("ROLLBACK");
    response.status(500).json({ success: false, message: "Unable to update student status" });
  } finally {
    client.release();
  }
});

studentsRouter.get("/:id/qr", async (request, response) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const student = await client.query("SELECT id, enrollment_status FROM students WHERE id::text=$1 OR student_id=$1 FOR UPDATE", [request.params.id]);
    if (!student.rows[0]) {
      await client.query("ROLLBACK");
      response.status(404).json({ success: false, message: "Student not found" });
      return;
    }
    if (student.rows[0].enrollment_status !== "Active") {
      await client.query("ROLLBACK");
      response.status(400).json({ success: false, message: "Inactive students cannot use a QR code" });
      return;
    }
    const qr = await client.query("SELECT qr_token_encrypted,is_active FROM student_qr_codes WHERE student_id=$1 AND is_active=TRUE", [student.rows[0].id]);
    if (!qr.rows[0]?.qr_token_encrypted) {
      const token = createQrToken();
      await client.query("UPDATE student_qr_codes SET is_active=FALSE, deactivated_at=NOW() WHERE student_id=$1 AND is_active=TRUE", [student.rows[0].id]);
      await client.query(
        "INSERT INTO student_qr_codes (student_id,qr_token_hash,qr_token_encrypted,is_active) VALUES ($1,$2,$3,TRUE)",
        [student.rows[0].id, hashQrToken(token), encryptQrToken(token)],
      );
      const qrImage = await createQrImage(token);
      await client.query("COMMIT");
      response.json({ success: true, generated: true, qrImage });
      return;
    }
    const token = decryptQrToken(qr.rows[0].qr_token_encrypted);
    const qrImage = await createQrImage(token);
    await client.query("COMMIT");
    response.json({ success: true, qrImage });
  } catch {
    await client.query("ROLLBACK");
    response.status(500).json({ success: false, message: "Unable to load QR code" });
  } finally {
    client.release();
  }
});

studentsRouter.post("/:id/qr/regenerate", async (request, response) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const student = await client.query("SELECT id, enrollment_status FROM students WHERE id::text=$1 OR student_id=$1", [request.params.id]);
    if (!student.rows[0]) {
      await client.query("ROLLBACK");
      response.status(404).json({ success: false, message: "Student not found" });
      return;
    }
    if (student.rows[0].enrollment_status !== "Active") {
      await client.query("ROLLBACK");
      response.status(400).json({ success: false, message: "Inactive students cannot receive a QR code" });
      return;
    }
    await client.query("UPDATE student_qr_codes SET is_active=FALSE, deactivated_at=NOW() WHERE student_id=$1 AND is_active=TRUE", [student.rows[0].id]);
    const token = createQrToken();
    await client.query("INSERT INTO student_qr_codes (student_id,qr_token_hash,qr_token_encrypted,is_active) VALUES ($1,$2,$3,TRUE)", [student.rows[0].id, hashQrToken(token), encryptQrToken(token)]);
    const qrImage = await createQrImage(token);
    await client.query("COMMIT");
    response.json({ success: true, message: "QR code replaced. The previous code is invalid.", qrImage });
  } catch {
    await client.query("ROLLBACK");
    response.status(500).json({ success: false, message: "Unable to replace QR code" });
  } finally {
    client.release();
  }
});

studentsRouter.get("/:id/attendance", async (request, response) => {
  try {
    const student = await pool.query("SELECT id FROM students WHERE id::text=$1 OR student_id=$1", [request.params.id]);
    if (!student.rows[0]) {
      response.status(404).json({ success: false, message: "Student not found" });
      return;
    }
    const result = await pool.query("SELECT * FROM attendance_records WHERE student_id=$1 ORDER BY attendance_date DESC", [student.rows[0].id]);
    response.json({ success: true, data: result.rows });
  } catch {
    response.status(500).json({ success: false, message: "Unable to load attendance history" });
  }
});
