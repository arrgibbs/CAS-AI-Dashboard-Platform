import type { ErrorRequestHandler } from "express";
import { env } from "../config/env.js";

/**
 * Centralized error handler — must be the last middleware registered.
 * Catches any unhandled errors thrown from route handlers and async middleware.
 * Returns a safe, generic message to clients; full stack is only logged server-side.
 */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  const isDevMode = env.nodeEnv === "development";

  console.error("[ERROR]", err);

  // Multer file size errors surface as a specific error code.
  if (err?.code === "LIMIT_FILE_SIZE") {
    res.status(413).json({ error: "File exceeds the maximum allowed size." });
    return;
  }

  res.status(500).json({
    error: "An unexpected error occurred. Please try again.",
    ...(isDevMode && { detail: err instanceof Error ? err.message : String(err) }),
  });
};
