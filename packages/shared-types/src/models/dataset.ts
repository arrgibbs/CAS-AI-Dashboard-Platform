export type DatasetFileType = "csv" | "xlsx";

export type DatasetStatus = "uploading" | "validating" | "ready" | "error";

export interface Dataset {
  id: string;
  workspaceId: string;
  name: string;
  fileName: string;
  fileType: DatasetFileType;
  fileSizeBytes: number;
  storagePath: string;
  status: DatasetStatus;
  confirmedAt: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface DatasetVersion {
  id: string;
  datasetId: string;
  workspaceId: string;
  version: number;
  storagePath: string;
  createdAt: string;
}

export interface DatasetValidationResult {
  id: string;
  datasetId: string;
  workspaceId: string;
  valid: boolean;
  rowCount: number;
  columns: DatasetColumn[];
  errors: string[];
  validatedAt: string;
}

export interface DatasetColumn {
  name: string;
  detectedType: "string" | "number" | "date" | "boolean";
  role: "dimension" | "measure" | "date" | "identifier" | "unknown";
  nullable: boolean;
  sampleValues: string[];
}
