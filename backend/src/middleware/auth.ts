import type { NextFunction, Request, Response } from "express";
import { verifySession } from "../config/session";

declare global {
  namespace Express {
    interface Request {
      admin?: { id: string; username: string; role: string };
    }
  }
}

export function requireAuth(request: Request, response: Response, next: NextFunction) {
  const session = verifySession(request.cookies?.alci_session ?? "");
  if (!session) {
    response.status(401).json({ success: false, message: "Unauthorized" });
    return;
  }
  request.admin = session;
  next();
}
