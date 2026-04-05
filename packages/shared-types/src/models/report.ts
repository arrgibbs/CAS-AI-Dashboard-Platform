export interface Report {
  id: string;
  workspaceId: string;
  dashboardId: string;
  title: string;
  executiveSummary: string;
  status: "generating" | "ready" | "error";
  exportPath?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}
