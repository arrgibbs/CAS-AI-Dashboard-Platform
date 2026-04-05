import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { requirePermissions, requireWorkspaceMember } from "../../middleware/rbac.js";
import {
  getUserMemberships,
  getWorkspace,
} from "./workspace.service.js";
import { getAuditEvents } from "../audit/audit.service.js";

export const workspaceRouter = Router();

/**
 * GET /workspaces
 * List workspaces the current user belongs to.
 */
workspaceRouter.get("/", requireAuth, (req, res) => {
  const memberships = getUserMemberships(req.userId!);
  const workspaces = memberships
    .map((m) => {
      const ws = getWorkspace(m.workspaceId);
      return ws ? { ...ws, role: m.role } : null;
    })
    .filter(Boolean);
  res.json({ workspaces });
});

/**
 * GET /workspaces/:workspaceId
 * Get workspace details (requires membership).
 */
workspaceRouter.get("/:workspaceId", requireAuth, requireWorkspaceMember, (req, res) => {
  const ws = getWorkspace(req.params.workspaceId as string);
  if (!ws) {
    res.status(404).json({ error: "Workspace not found" });
    return;
  }
  res.json({ workspace: ws });
});

/**
 * GET /workspaces/:workspaceId/settings
 */
workspaceRouter.get(
  "/:workspaceId/settings",
  requireAuth,
  requirePermissions("settings:manage"),
  (req, res) => {
    res.json({ message: "Settings accessible — you have the settings:manage permission" });
  },
);

/**
 * GET /workspaces/:workspaceId/audit-events
 * Returns workspace-scoped audit log. Requires audit:view permission.
 * Supports optional ?limit and ?eventType query params.
 */
workspaceRouter.get(
  "/:workspaceId/audit-events",
  requireAuth,
  requirePermissions("audit:view"),
  (req, res) => {
    const workspaceId = req.params.workspaceId as string;
    const limitParam = req.query.limit;
    const eventType = req.query.eventType as string | undefined;

    let events = getAuditEvents(workspaceId);

    if (eventType) {
      events = events.filter((e) => e.eventType === eventType);
    }

    const limit = limitParam ? Math.min(Number(limitParam), 1000) : 500;
    // Return most-recent first.
    const page = events.slice(-limit).reverse();

    res.json({ events: page, total: events.length });
  },
);
