import { Router } from "express";
import { findUserByEmail, verifyPassword, toPublicUser, createUser } from "../users/user.service.js";
import { signToken, isMfaSatisfied } from "./auth.service.js";
import { logAuditEvent } from "../audit/audit.service.js";
import { getUserMemberships } from "../workspaces/workspace.service.js";
import { requireAuth } from "../../middleware/auth.js";
import { env } from "../../config/env.js";
import { authLimiter } from "../../middleware/rate-limit.js";

export const authRouter = Router();

/**
 * POST /auth/login
 * Body: { email, password, mfaToken? }
 */
authRouter.post("/login", authLimiter, async (req, res) => {
  const { email, password, mfaToken } = req.body as {
    email?: string;
    password?: string;
    mfaToken?: string;
  };

  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required" });
    return;
  }

  const user = findUserByEmail(email);
  if (!user) {
    logAuditEvent({
      eventType: "auth.login_failure",
      actorUserId: "unknown",
      workspaceId: "unknown",
      success: false,
      metadata: { email, reason: "user_not_found" },
    });
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const valid = await verifyPassword(user, password);
  if (!valid) {
    logAuditEvent({
      eventType: "auth.login_failure",
      actorUserId: user.id,
      workspaceId: "unknown",
      success: false,
      metadata: { email, reason: "bad_password" },
    });
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  // MFA gate — architecture is ready, enforcement is not yet active.
  if (user.mfaEnabled && !isMfaSatisfied(user.id, mfaToken)) {
    res.status(403).json({
      error: "MFA verification required",
      mfaRequired: true,
    });
    return;
  }

  const token = await signToken(user.id, user.email);

  // Pick the first workspace for convenience; frontend can switch later.
  const memberships = getUserMemberships(user.id);
  const defaultWorkspaceId = memberships[0]?.workspaceId ?? null;

  logAuditEvent({
    eventType: "auth.login_success",
    actorUserId: user.id,
    workspaceId: defaultWorkspaceId ?? "none",
    success: true,
  });

  res.json({
    token,
    user: toPublicUser(user),
    workspaceId: defaultWorkspaceId,
  });
});

/**
 * POST /auth/register
 * Body: { email, displayName, password }
 * Disabled by default. Set REGISTRATION_ENABLED=true to enable in dev/testing.
 */
authRouter.post("/register", async (req, res) => {
  if (!env.registrationEnabled) {
    res.status(403).json({ error: "Registration is not available." });
    return;
  }
  const { email, displayName, password } = req.body as {
    email?: string;
    displayName?: string;
    password?: string;
  };

  if (!email || !displayName || !password) {
    res.status(400).json({ error: "email, displayName, and password are required" });
    return;
  }

  if (password.length < 8) {
    res.status(400).json({ error: "Password must be at least 8 characters" });
    return;
  }

  try {
    const user = await createUser(email, displayName, password);
    const token = await signToken(user.id, user.email);
    res.status(201).json({ token, user: toPublicUser(user) });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Registration failed";
    res.status(409).json({ error: message });
  }
});

/**
 * GET /auth/me
 * Returns the current authenticated user.
 */
authRouter.get("/me", requireAuth, (req, res) => {
  const user = findUserByEmail(req.userEmail!);
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  const memberships = getUserMemberships(user.id);
  res.json({ user: toPublicUser(user), memberships });
});
