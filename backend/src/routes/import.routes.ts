import { Router } from "express";
import multer from "multer";
import * as XLSX from "xlsx";
import { z } from "zod";
import { pool } from "../config/database";
import { requireAuth } from "../middleware/auth";
import { generateStudentId } from "../services/student-id.service";
import { createQrImage, createQrToken, encryptQrToken, hashQrToken } from "../services/qr.service";

export const importRouter = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_request, file, callback) => {
    const allowed = /\.(xlsx|xls|csv)$/i.test(file.originalname);
    if (allowed) callback(null, true);
    else callback(null, false);
  },
});

const rowSchema = z.object({
  "First Name": z.string().min(1),
  "Middle Name": z.string().optional(),
  "Last Name": z.string().min(1),
  "Suffix": z.string().optional(),
  "Date of Birth": z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  "Gender": z.enum(["Male", "Female", "Other"]),
  "Grade Level": z.string().min(1),
  "Section": z.string().min(1),
  "School Year": z.string().regex(/^\d{4}-\d{4}$/),
  "Parent/Guardian Name": z.string().min(1),
  "Parent/Guardian Phone": z.string().regex(/^\+?[0-9 ()-]{7,20}$/),
});

importRouter.use(requireAuth);

importRouter.get("/template", (_request, response) => {
  const worksheet = XLSX.utils.json_to_sheet([{
    "First Name": "", "Middle Name": "", "Last Name": "", "Suffix": "",
    "Date of Birth": "2013-08-14", "Gender": "Female", "Grade Level": "Grade 7",
    "Section": "Rizal", "School Year": "2026-2027",
    "Parent/Guardian Name": "", "Parent/Guardian Phone": "+63",
  }]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Students");
  const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
  response.setHeader("Content-Disposition", "attachment; filename=alci_student_import_template.xlsx");
  response.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  response.send(buffer);
});

importRouter.post("/preview", upload.single("file"), async (request, response) => {
  if (!request.file) {
    response.status(400).json({ success: false, message: "A CSV or XLSX file is required" });
    return;
  }
  try {
    const workbook = XLSX.read(request.file.buffer, { type: "buffer" });
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[workbook.SheetNames[0]], { defval: "" });
    const preview = [];
    for (let index = 0; index < rows.length; index += 1) {
      const parsed = rowSchema.safeParse(rows[index]);
      const name = `${String(rows[index]["First Name"] ?? "")} ${String(rows[index]["Last Name"] ?? "")}`.trim();
      if (!parsed.success) preview.push({ row: index + 2, name, status: "Invalid", errors: parsed.error.flatten().fieldErrors });
      else preview.push({ row: index + 2, name, status: "Valid", data: parsed.data });
    }
    response.json({ success: true, data: { totalRows: rows.length, preview } });
  } catch {
    response.status(400).json({ success: false, message: "Unable to read the uploaded file" });
  }
});

importRouter.post("/confirm", async (request, response) => {
  const parsed = z.object({ rows: z.array(rowSchema).min(1) }).safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ success: false, message: "Invalid import confirmation" });
    return;
  }
  const client = await pool.connect();
  let successful = 0;
  let failed = 0;
  let duplicates = 0;
  try {
    await client.query("BEGIN");
    for (const row of parsed.data.rows) {
      try {
        const duplicate = await client.query(
          "SELECT id FROM students WHERE first_name=$1 AND last_name=$2 AND date_of_birth=$3",
          [row["First Name"], row["Last Name"], row["Date of Birth"]],
        );
        if (duplicate.rows[0]) {
          duplicates += 1;
          continue;
        }
        const schoolName = row["School Year"];
        const [startYear, endYear] = schoolName.split("-").map(Number);
        let school = await client.query("SELECT id FROM school_years WHERE school_year_name=$1", [schoolName]);
        if (!school.rows[0]) {
          school = await client.query(
            `INSERT INTO school_years (school_year_name,start_date,end_date,is_active)
             VALUES ($1,$2,$3,TRUE) ON CONFLICT (school_year_name) DO UPDATE SET is_active=TRUE RETURNING id`,
            [schoolName, `${startYear}-06-15`, `${endYear}-03-31`],
          );
        }
        const studentId = await generateStudentId(client, endYear);
        const token = createQrToken();
        const student = await client.query(
          `INSERT INTO students (student_id,first_name,middle_name,last_name,suffix,date_of_birth,gender,parent_guardian_name,parent_guardian_phone,enrollment_status)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'Active') RETURNING id,student_id`,
          [studentId, row["First Name"], row["Middle Name"] || null, row["Last Name"], row["Suffix"] || null,
           row["Date of Birth"], row["Gender"], row["Parent/Guardian Name"], row["Parent/Guardian Phone"]],
        );
        await client.query(
          "INSERT INTO student_enrollments (student_id,school_year_id,grade_level,section,enrollment_status) VALUES ($1,$2,$3,$4,'Active')",
          [student.rows[0].id, school.rows[0].id, row["Grade Level"], row["Section"]],
        );
        await client.query("INSERT INTO student_qr_codes (student_id,qr_token_hash,qr_token_encrypted,is_active) VALUES ($1,$2,$3,TRUE)", [student.rows[0].id, hashQrToken(token), encryptQrToken(token)]);
        await createQrImage(token);
        successful += 1;
      } catch {
        failed += 1;
      }
    }
    await client.query("COMMIT");
    response.json({ success: true, data: { totalRows: parsed.data.rows.length, successfullyImported: successful, failedRows: failed, duplicateRecords: duplicates } });
  } catch {
    await client.query("ROLLBACK");
    response.status(500).json({ success: false, message: "Unable to complete import" });
  } finally {
    client.release();
  }
});
