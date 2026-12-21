import crypto from "crypto";
import { Router } from "express";
import { z } from "zod";
import { pool } from "../config/database";
import { requireAuth } from "../middleware/auth";

export const attendanceRouter = Router();
attendanceRouter.use(requireAuth);

function manilaDate(): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function manilaTime(): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Manila",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date());
}

function formatTime(value: string | null): string | null {
  if (!value) return null;
  const [hourString, minute, second = "00"] = value.split(":");
  let hour = Number(hourString);
  const suffix = hour >= 12 ? "PM" : "AM";
  hour = hour % 12 || 12;
  return `${hour}:${minute}:${second} ${suffix}`;
}

function formatManilaDate(value: string): string {
  const [year, month, day] = value.split("-");
  return `${month}-${day}-${year}`;
}

attendanceRouter.post("/scan", async (request, response) => {
  const parsed = z.object({ qrToken: z.string().trim().min(1).max(500) }).safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ success: false, message: "A valid QR token is required" });
    return;
  }

  const tokenHash = crypto.createHash("sha256").update(parsed.data.qrToken).digest("hex");
  const date = manilaDate();
  const time = manilaTime();
  const exactTime = new Date();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const qrResult = await client.query(
      `SELECT s.id, s.student_id, s.first_name, s.middle_name, s.last_name, s.suffix,
              s.photo_url, s.enrollment_status,
              e.grade_level, e.section, e.school_year_id
       FROM student_qr_codes q
       JOIN students s ON s.id=q.student_id
       LEFT JOIN LATERAL (
         SELECT grade_level, section, school_year_id
         FROM student_enrollments
         WHERE student_id=s.id
         ORDER BY created_at DESC
         LIMIT 1
       ) e ON TRUE
       WHERE q.qr_token_hash=$1 AND q.is_active=TRUE
       FOR UPDATE OF s`,
      [tokenHash],
    );

    if (!qrResult.rows[0]) {
      await client.query("ROLLBACK");
      response.status(404).json({ success: false, code: "INVALID_QR", message: "Invalid or deactivated QR code" });
      return;
    }

    const student = qrResult.rows[0];
    if (student.enrollment_status !== "Active") {
      await client.query("ROLLBACK");
      response.status(403).json({
        success: false,
        code: "INACTIVE_STUDENT",
        message: "This student is inactive and cannot record attendance",
      });
      return;
    }

    let schoolYearId = student.school_year_id as string | null;
    if (!schoolYearId) {
      const activeYear = await client.query("SELECT id FROM school_years WHERE is_active=TRUE LIMIT 1");
      schoolYearId = activeYear.rows[0]?.id ?? null;
    }
    if (!schoolYearId) {
      await client.query("ROLLBACK");
      response.status(409).json({ success: false, code: "NO_SCHOOL_YEAR", message: "No active school year is configured" });
      return;
    }

    const existing = await client.query(
      `SELECT id, time_in, time_out, attendance_status
       FROM attendance_records
       WHERE student_id=$1 AND attendance_date=$2::date
       FOR UPDATE`,
      [student.id, date],
    );

    if (existing.rows[0]?.time_out) {
      await client.query("ROLLBACK");
      response.status(409).json({
        success: false,
        code: "ATTENDANCE_COMPLETED",
        message: "Attendance already completed for today.",
        student: {
          id: student.id,
          studentId: student.student_id,
          name: [student.first_name, student.middle_name, student.last_name, student.suffix].filter(Boolean).join(" "),
          gradeLevel: student.grade_level,
          section: student.section,
          photoUrl: student.photo_url,
        },
      });
      return;
    }

    if (!existing.rows[0]) {
      await client.query(
        `INSERT INTO attendance_records
         (student_id, school_year_id, attendance_date, time_in, time_in_at, attendance_status)
         VALUES ($1,$2,$3::date,$4::time,$5,'Present')`,
        [student.id, schoolYearId, date, time, exactTime],
      );
      await client.query("COMMIT");
      response.json({
        success: true,
        code: "TIME_IN_RECORDED",
        message: "TIME IN RECORDED",
        date,
        displayDate: formatManilaDate(date),
        time,
        displayTime: formatTime(time),
        student: {
          id: student.id,
          studentId: student.student_id,
          name: [student.first_name, student.middle_name, student.last_name, student.suffix].filter(Boolean).join(" "),
          gradeLevel: student.grade_level,
          section: student.section,
          photoUrl: student.photo_url,
        },
      });
      return;
    }

    await client.query(
      `UPDATE attendance_records
       SET time_out=$2::time, time_out_at=$3, attendance_status='Present', updated_at=NOW()
       WHERE id=$1`,
      [existing.rows[0].id, time, exactTime],
    );
    await client.query("COMMIT");
    response.json({
      success: true,
      code: "TIME_OUT_RECORDED",
      message: "TIME OUT RECORDED",
      date,
      displayDate: formatManilaDate(date),
      time,
      displayTime: formatTime(time),
      student: {
        id: student.id,
        studentId: student.student_id,
        name: [student.first_name, student.middle_name, student.last_name, student.suffix].filter(Boolean).join(" "),
        gradeLevel: student.grade_level,
        section: student.section,
        photoUrl: student.photo_url,
      },
    });
  } catch (error) {
    await client.query("ROLLBACK");
    response.status(500).json({ success: false, message: "Unable to process attendance scan" });
  } finally {
    client.release();
  }
});

attendanceRouter.get("/today", async (_request, response) => {
  const date = manilaDate();
  try {
    const [summary, recent] = await Promise.all([
      pool.query(
        `SELECT
           COUNT(*) FILTER (WHERE time_in IS NOT NULL)::int AS total_time_in,
           COUNT(*) FILTER (WHERE time_out IS NOT NULL)::int AS total_time_out,
           COUNT(*) FILTER (WHERE time_in IS NOT NULL AND time_out IS NULL)::int AS incomplete
         FROM attendance_records
         WHERE attendance_date=$1::date`,
        [date],
      ),
      pool.query(
        `SELECT s.student_id, s.first_name, s.middle_name, s.last_name, s.suffix,
                a.attendance_date::text AS attendance_date,
                a.time_in, a.time_out, a.updated_at
         FROM attendance_records a
         JOIN students s ON s.id=a.student_id
         WHERE a.attendance_date=$1::date
         ORDER BY COALESCE(a.time_out_at,a.time_in_at,a.updated_at) DESC
         LIMIT 20`,
        [date],
      ),
    ]);
    response.json({
      success: true,
      date,
      data: {
        totalTimeIn: summary.rows[0].total_time_in,
        totalTimeOut: summary.rows[0].total_time_out,
        incomplete: summary.rows[0].incomplete,
        recent: recent.rows.map((row) => ({
          studentId: row.student_id,
          name: [row.first_name, row.middle_name, row.last_name, row.suffix].filter(Boolean).join(" "),
          date: row.attendance_date,
          timeIn: formatTime(row.time_in),
          timeOut: formatTime(row.time_out),
          scanType: row.time_out ? "Time-out" : "Time-in",
          time: formatTime(row.time_out || row.time_in),
        })),
      },
    });
  } catch {
    response.status(500).json({ success: false, message: "Unable to load today's attendance" });
  }
});
