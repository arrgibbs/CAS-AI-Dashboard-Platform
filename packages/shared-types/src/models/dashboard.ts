export interface Dashboard {
  id: string;
  workspaceId: string;
  datasetId: string;
  title: string;
  description: string;
  domain: "cybersecurity" | "vendor_risk" | "compliance" | "executive_reporting";
  status: "generating" | "ready" | "error";
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardVersion {
  id: string;
  dashboardId: string;
  version: number;
  spec: DashboardSpec;
  createdAt: string;
}

export interface DashboardSpec {
  kpis: KPICard[];
  charts: ChartSpec[];
  narrative?: string;
}

export interface KPICard {
  id: string;
  label: string;
  value: string | number;
  unit?: string;
  trend?: "up" | "down" | "flat";
  trendValue?: string;
}

export interface ChartSpec {
  id: string;
  type: "bar" | "line" | "pie" | "area" | "table";
  title: string;
  xField?: string;
  yField?: string;
  groupField?: string;
  data?: Record<string, unknown>[];
}
