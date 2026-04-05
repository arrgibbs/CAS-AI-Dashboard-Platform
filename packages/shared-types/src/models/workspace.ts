import type { Role } from "./rbac";

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceMembership {
  id: string;
  userId: string;
  workspaceId: string;
  role: Role;
  invitedBy: string | null;
  createdAt: string;
  updatedAt: string;
}
