export interface AIActionLog {
  id: string;
  userId: string;
  workspaceId: string;
  objectType?: string;
  objectId?: string;
  actionType: string;
  provider: string;
  model: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}
