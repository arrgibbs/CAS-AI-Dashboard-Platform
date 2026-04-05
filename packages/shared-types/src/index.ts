// CAS Generative Dashboard Platform — Shared Types

// User
export type { User, UserStatus } from "./models/user";

// Workspace
export type { Workspace, WorkspaceMembership } from "./models/workspace";

// RBAC
export type { Role, Permission } from "./models/rbac";
export { ROLE_PERMISSIONS } from "./models/rbac";

// Dataset
export type {
  Dataset,
  DatasetVersion,
  DatasetValidationResult,
  DatasetColumn,
  DatasetFileType,
  DatasetStatus,
} from "./models/dataset";

// Dashboard
export type {
  Dashboard,
  DashboardVersion,
  DashboardSpec,
  KPICard,
  ChartSpec,
} from "./models/dashboard";

// Report
export type { Report } from "./models/report";

// Alert
export type { Alert } from "./models/alert";

// Audit
export type { AuditEvent, AuditEventType } from "./models/audit";

// AI Action Log
export type { AIActionLog } from "./models/ai-action-log";

// Workspace Settings
export type { WorkspaceSettings } from "./models/workspace-settings";
