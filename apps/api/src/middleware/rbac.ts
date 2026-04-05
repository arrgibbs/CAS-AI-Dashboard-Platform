import type { Request, Response, NextFunction } from "express";
import type { Permission } from "@cas/shared-types";
import { ROLE_PERMISSIONS } from "@cas/shared-types";
import { getUserRole } from "../modules/workspaces/workspace.service.js";

/**
 * Reads workspace ID from req.params.workspaceId or req.headers["x-workspace-id"].
 * All workspace-scoped routes must provide one of these.
 */
function resolveWorkspaceId(req: Request): string | undefined {
  return (req.params.workspaceId as string) ?? (req.headers["x-workspace-id"] as string);
}

/**
 * Returns middleware that checks the user holds ALL of the listed permissions
 * within the target workspace.
 *
 * Usage:
 *   router.get("/dashboards", requireAuth, requirePermissions("dashboards:view"), handler);
 */
export function requirePermissions(...required: Permission[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ error: "Not authenticated" });
      return;
    }

    const workspaceId = resolveWorkspaceId(req);
    if (!workspaceId) {
      res.status(400).json({ error: "Missing workspace context" });
      return;
    }

    const role = getUserRole(userId, workspaceId);
    if (!role) {
      res.status(403).json({ error: "Not a member of this workspace" });
      return;
    }

    const granted = ROLE_PERMISSIONS[role];
    const missing = required.filter((p) => !granted.includes(p));
    if (missing.length > 0) {
      res.status(403).json({ error: "Insufficient permissions", missing });
      return;
    }

    next();
  };
}

/**
 * Lightweight check: user must be a member of the workspace (any role).
 */
export function requireWorkspaceMember(req: Request, res: Response, next: NextFunction) {
  const userId = req.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const workspaceId = resolveWorkspaceId(req);
  if (!workspaceId) {
    res.status(400).json({ error: "Missing workspace context" });
    return;
  }

  const role = getUserRole(userId, workspaceId);
  if (!role) {
    res.status(403).json({ error: "Not a member of this workspace" });
    return;
  }

  next();
}
