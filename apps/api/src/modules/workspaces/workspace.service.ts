import type { Workspace, WorkspaceMembership, Role } from "@cas/shared-types";
import { v4 as uuid } from "uuid";

// In-memory stores for MVP — swap for PostgreSQL later.
const workspaces: Map<string, Workspace> = new Map();
const memberships: Map<string, WorkspaceMembership> = new Map();

// Seed a default workspace tied to the demo admin.
const SEED_WS_ID = "00000000-0000-0000-0000-000000000010";
const SEED_USER_ID = "00000000-0000-0000-0000-000000000001";

workspaces.set(SEED_WS_ID, {
  id: SEED_WS_ID,
  name: "Default Workspace",
  slug: "default",
  ownerId: SEED_USER_ID,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

const seedMembership: WorkspaceMembership = {
  id: uuid(),
  userId: SEED_USER_ID,
  workspaceId: SEED_WS_ID,
  role: "workspace_admin",
  invitedBy: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};
memberships.set(seedMembership.id, seedMembership);

export function getWorkspace(id: string): Workspace | undefined {
  return workspaces.get(id);
}

export function getUserMemberships(userId: string): WorkspaceMembership[] {
  return [...memberships.values()].filter((m) => m.userId === userId);
}

export function getMembership(userId: string, workspaceId: string): WorkspaceMembership | undefined {
  return [...memberships.values()].find(
    (m) => m.userId === userId && m.workspaceId === workspaceId,
  );
}

export function getUserRole(userId: string, workspaceId: string): Role | undefined {
  return getMembership(userId, workspaceId)?.role;
}

export function createWorkspace(name: string, slug: string, ownerId: string): Workspace {
  const now = new Date().toISOString();
  const ws: Workspace = { id: uuid(), name, slug, ownerId, createdAt: now, updatedAt: now };
  workspaces.set(ws.id, ws);

  // Owner gets workspace_admin automatically.
  const mem: WorkspaceMembership = {
    id: uuid(),
    userId: ownerId,
    workspaceId: ws.id,
    role: "workspace_admin",
    invitedBy: null,
    createdAt: now,
    updatedAt: now,
  };
  memberships.set(mem.id, mem);
  return ws;
}

export function addMember(
  workspaceId: string,
  userId: string,
  role: Role,
  invitedBy: string,
): WorkspaceMembership {
  const existing = getMembership(userId, workspaceId);
  if (existing) throw new Error("User is already a member");
  const now = new Date().toISOString();
  const mem: WorkspaceMembership = {
    id: uuid(),
    userId,
    workspaceId,
    role,
    invitedBy,
    createdAt: now,
    updatedAt: now,
  };
  memberships.set(mem.id, mem);
  return mem;
}
