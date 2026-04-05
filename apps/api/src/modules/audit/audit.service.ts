import type { AuditEvent, AuditEventType } from "@cas/shared-types";
import { v4 as uuid } from "uuid";

// In-memory store for MVP — swap for PostgreSQL insert later.
const auditLog: AuditEvent[] = [];

interface LogParams {
  eventType: AuditEventType;
  actorUserId: string;
  workspaceId: string;
  targetObjectType?: string;
  targetObjectId?: string;
  success: boolean;
  metadata?: Record<string, unknown>;
}

export function logAuditEvent(params: LogParams): AuditEvent {
  const event: AuditEvent = {
    id: uuid(),
    timestamp: new Date().toISOString(),
    ...params,
  };
  auditLog.push(event);
  console.log(`[AUDIT] ${event.eventType} by=${event.actorUserId} success=${event.success}`);
  return event;
}

export function getAuditEvents(workspaceId: string): AuditEvent[] {
  return auditLog.filter((e) => e.workspaceId === workspaceId);
}
