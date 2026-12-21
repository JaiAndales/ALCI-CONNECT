import { Router } from "express";
import { pool } from "../config/database";
import { requireAuth } from "../middleware/auth";

export const dashboardRouter = Router();
dashboardRouter.use(requireAuth);

dashboardRouter.get("/summary", async (_request, response) => {
  try {
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
    const [active, present, incomplete, recent] = await Promise.all([
      pool.query("SELECT COUNT(*)::int AS count FROM students WHERE enrollment_status='Active'"),
      pool.query("SELECT COUNT(*)::int AS count FROM attendance_records WHERE attendance_date=$1 AND time_in IS NOT NULL", [today]),
      pool.query("SELECT COUNT(*)::int AS count FROM attendance_records WHERE attendance_date=$1 AND time_out IS NULL", [today]),
      pool.query(
        `SELECT s.student_id, s.first_name, s.last_name, a.attendance_date, a.time_in, a.time_out, a.attendance_status
         FROM attendance_records a JOIN students s ON s.id=a.student_id
         ORDER BY a.updated_at DESC LIMIT 8`,
      ),
    ]);
    response.json({
      success: true,
      data: {
        totalActiveStudents: active.rows[0].count,
        presentToday: present.rows[0].count,
        notYetArrived: Math.max(0, active.rows[0].count - present.rows[0].count),
        incompleteAttendance: incomplete.rows[0].count,
        recentActivity: recent.rows,
      },
    });
  } catch {
    response.status(500).json({ success: false, message: "Unable to load dashboard summary" });
  }
});
