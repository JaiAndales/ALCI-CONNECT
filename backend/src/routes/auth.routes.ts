import bcrypt from "bcryptjs";
import { Router } from "express";
import { z } from "zod";
import { pool } from "../config/database";
import { signSession } from "../config/session";
import { requireAuth } from "../middleware/auth";

export const authRouter = Router();

authRouter.post("/login", async (request, response) => {
  const parsed = z.object({
    username: z.string().min(1),
    password: z.string().min(1),
  }).safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ success: false, message: "Username and password are required" });
    return;
  }
  try {
    const result = await pool.query(
      "SELECT id, full_name, username, email, password_hash, role FROM admin_users WHERE username = $1 AND is_active = TRUE",
      [parsed.data.username],
    );
    const admin = result.rows[0];
    if (!admin || !(await bcrypt.compare(parsed.data.password, admin.password_hash))) {
      response.status(401).json({ success: false, message: "Invalid username or password" });
      return;
    }
    const token = signSession({ id: admin.id, username: admin.username, role: admin.role });
    response.cookie("alci_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 8 * 60 * 60 * 1000,
      path: "/",
    });
    response.json({
      success: true,
      admin: { id: admin.id, fullName: admin.full_name, username: admin.username, email: admin.email, role: admin.role },
    });
  } catch (error) {
    response.status(500).json({ success: false, message: "Unable to process login" });
  }
});

authRouter.post("/logout", (_request, response) => {
  response.clearCookie("alci_session", { path: "/" });
  response.json({ success: true, message: "Logged out" });
});

authRouter.get("/me", requireAuth, async (request, response) => {
  const result = await pool.query(
    "SELECT id, full_name, username, email, role FROM admin_users WHERE id = $1 AND is_active = TRUE",
    [request.admin?.id],
  );
  if (!result.rows[0]) {
    response.status(401).json({ success: false, message: "Unauthorized" });
    return;
  }
  const admin = result.rows[0];
  response.json({
    success: true,
    admin: { id: admin.id, fullName: admin.full_name, username: admin.username, email: admin.email, role: admin.role },
  });
});
