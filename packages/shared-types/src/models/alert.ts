export interface Alert {
  id: string;
  workspaceId: string;
  dashboardId: string;
  kpiId: string;
  name: string;
  operator: "gt" | "lt" | "gte" | "lte" | "eq";
  threshold: number;
  enabled: boolean;
  ownerId: string;
  lastEvaluatedAt?: string;
  lastTriggeredAt?: string;
  createdAt: string;
  updatedAt: string;
}
