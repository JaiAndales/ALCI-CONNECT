import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import cookieParser from "cookie-parser";
import { authRouter } from "./routes/auth.routes";
import { studentsRouter } from "./routes/students.routes";
import { dashboardRouter } from "./routes/dashboard.routes";
import { importRouter } from "./routes/import.routes";
import { attendanceRouter } from "./routes/attendance.routes";

dotenv.config();

const app = express();
const port = Number(process.env.PORT ?? 4000);
const frontendOrigin = process.env.FRONTEND_ORIGIN ?? "http://localhost:3000";

app.use(cors({
  origin: frontendOrigin,
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express.json());
app.use(cookieParser());

app.use("/api/auth", authRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/students/import", importRouter);
app.use("/api/students", studentsRouter);
app.use("/api/attendance", attendanceRouter);

app.get("/api/health", (_request, response) => {
  response.json({
    success: true,
    message: "ALCI Connect API is running",
  });
});

app.listen(port, () => {
  console.log(`ALCI Connect API listening on http://localhost:${port}`);
});
