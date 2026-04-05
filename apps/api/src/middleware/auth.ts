import type { Request, Response, NextFunction } from "express";
import { verifyToken, type TokenPayload } from "../modules/auth/auth.service.js";
import { findUserById } from "../modules/users/user.service.js";

// Extend Express Request to carry authenticated user info.
declare global {
  namespace Express {
    interface Request {
      userId?: string;
      userEmail?: string;
    }
  }
}

/**
 * Requires a valid JWT in the Authorization header.
 * Populates req.userId and req.userEmail on success.
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Missing or invalid authorization header" });
    return;
  }

  const token = header.slice(7);
  let payload: TokenPayload;
  try {
    payload = await verifyToken(token);
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
    return;
  }

  // Ensure user still exists and is active.
  const user = findUserById(payload.sub);
  if (!user || user.status !== "active") {
    res.status(401).json({ error: "User account is not active" });
    return;
  }

  req.userId = payload.sub;
  req.userEmail = payload.email as string;
  next();
}
