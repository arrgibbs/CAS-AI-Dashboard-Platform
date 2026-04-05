export interface WorkspaceSettings {
  id: string;
  workspaceId: string;
  aiProvider: string;
  aiModel: string;
  maxUploadSizeMb: number;
  allowedFileTypes: ("csv" | "xlsx")[];
  alertsEnabled: boolean;
  qaEnabled: boolean;
  updatedAt: string;
}
