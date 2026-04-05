export type AuditEventType =
  | "auth.login_success"
  | "auth.login_failure"
  | "auth.mfa_enroll"
  | "auth.mfa_verify"
  | "auth.logout"
  | "dataset.upload"
  | "dataset.validation_confirmed"
  | "dataset.confirmed"
  | "dashboard.generated"
  | "prompt.submitted"
  | "report.generated"
  | "report.exported"
  | "alert.created"
  | "alert.updated"
  | "alert.deleted"
  | "alert.triggered"
  | "user.invited"
  | "user.removed"
  | "user.role_changed"
  | "settings.updated"
  | "ai.provider_used";

export interface AuditEvent {
  id: string;
  eventType: AuditEventType;
  timestamp: string;
  actorUserId: string;
  workspaceId: string;
  targetObjectType?: string;
  targetObjectId?: string;
  success: boolean;
  metadata?: Record<string, unknown>;
}
