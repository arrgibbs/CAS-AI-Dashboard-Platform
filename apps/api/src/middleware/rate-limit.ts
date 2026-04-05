import rateLimit from "express-rate-limit";
import { env } from "../config/env.js";

/**
 * Standard rate limiter for general API routes.
 * Applied to upload endpoints.
 */
export const apiLimiter = env.rateLimitEnabled
  ? rateLimit({
      windowMs: env.rateLimitWindowMs,
      max: env.rateLimitMaxRequests,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: "Too many requests. Please try again later." },
    })
  : (_req: unknown, _res: unknown, next: () => void) => next();

/**
 * Stricter limiter for auth endpoints (login).
 * Defaults to 10 attempts per window to limit brute-force.
 */
export const authLimiter = env.rateLimitEnabled
  ? rateLimit({
      windowMs: env.rateLimitWindowMs,
      max: env.authRateLimitMax,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: "Too many login attempts. Please try again later." },
    })
  : (_req: unknown, _res: unknown, next: () => void) => next();
