export type Role =
  | "workspace_admin"
  | "analyst"
  | "executive_viewer"
  | "super_admin";

export type Permission =
  | "users:manage"
  | "roles:assign"
  | "datasets:upload"
  | "datasets:validate"
  | "dashboards:generate"
  | "dashboards:view"
  | "qa:ask"
  | "reports:generate"
  | "reports:view"
  | "alerts:manage"
  | "alerts:view"
  | "audit:view"
  | "settings:manage";

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  workspace_admin: [
    "users:manage",
    "roles:assign",
    "datasets:upload",
    "datasets:validate",
    "dashboards:generate",
    "dashboards:view",
    "qa:ask",
    "reports:generate",
    "reports:view",
    "alerts:manage",
    "alerts:view",
    "audit:view",
    "settings:manage",
  ],
  analyst: [
    "datasets:upload",
    "datasets:validate",
    "dashboards:generate",
    "dashboards:view",
    "qa:ask",
    "reports:generate",
    "reports:view",
    "alerts:manage",
    "alerts:view",
  ],
  executive_viewer: [
    "dashboards:view",
    "reports:view",
    "qa:ask",
  ],
  super_admin: [
    "users:manage",
    "roles:assign",
    "datasets:upload",
    "datasets:validate",
    "dashboards:generate",
    "dashboards:view",
    "qa:ask",
    "reports:generate",
    "reports:view",
    "alerts:manage",
    "alerts:view",
    "audit:view",
    "settings:manage",
  ],
} as const;
