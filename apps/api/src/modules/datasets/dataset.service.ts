import type { Dataset, DatasetVersion, DatasetFileType, DatasetValidationResult } from "@cas/shared-types";
import { v4 as uuid } from "uuid";
import { getStorage, buildDatasetPath } from "../storage/index.js";
import { logAuditEvent } from "../audit/audit.service.js";
import { ingestFile, type IngestionResult } from "../ingestion/index.js";

// In-memory stores for MVP — swap for PostgreSQL later.
const datasets: Map<string, Dataset> = new Map();
const versions: Map<string, DatasetVersion> = new Map();

const ALLOWED_TYPES: ReadonlySet<string> = new Set(["csv", "xlsx"]);
const ALLOWED_MIME: Record<string, DatasetFileType> = {
  "text/csv": "csv",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "application/vnd.ms-excel": "xlsx",
};

export interface UploadParams {
  workspaceId: string;
  userId: string;
  fileName: string;
  mimeType: string;
  buffer: Buffer;
}

/**
 * Resolve and validate the file type from MIME and extension.
 * Returns null if the file is not allowed.
 */
export function resolveFileType(
  fileName: string,
  mimeType: string,
): DatasetFileType | null {
  // Check MIME first.
  const fromMime = ALLOWED_MIME[mimeType];

  // Then check extension.
  const ext = fileName.split(".").pop()?.toLowerCase();
  const fromExt = ext && ALLOWED_TYPES.has(ext) ? (ext as DatasetFileType) : null;

  // Both must agree if both are present; at least one must match.
  if (fromMime && fromExt && fromMime !== fromExt) return null;
  return fromMime ?? fromExt ?? null;
}

/**
 * Upload a dataset file and create the initial dataset + version records.
 */
export async function uploadDataset(params: UploadParams): Promise<Dataset> {
  const { workspaceId, userId, fileName, mimeType, buffer } = params;

  const fileType = resolveFileType(fileName, mimeType);
  if (!fileType) {
    throw new UploadError("File type not allowed. Only CSV and XLSX are accepted.");
  }

  const datasetId = uuid();
  const storagePath = buildDatasetPath(workspaceId, datasetId, fileName);

  // Persist to storage.
  const storage = getStorage();
  await storage.put(storagePath, buffer);

  const now = new Date().toISOString();

  // Create dataset record.
  const dataset: Dataset = {
    id: datasetId,
    workspaceId,
    name: fileName.replace(/\.[^.]+$/, ""),
    fileName,
    fileType,
    fileSizeBytes: buffer.length,
    storagePath,
    status: "validating",
    confirmedAt: null,
    createdBy: userId,
    createdAt: now,
    updatedAt: now,
  };
  datasets.set(datasetId, dataset);

  // Create initial version.
  const version: DatasetVersion = {
    id: uuid(),
    datasetId,
    workspaceId,
    version: 1,
    storagePath,
    createdAt: now,
  };
  versions.set(version.id, version);

  // Audit log.
  logAuditEvent({
    eventType: "dataset.upload",
    actorUserId: userId,
    workspaceId,
    targetObjectType: "dataset",
    targetObjectId: datasetId,
    success: true,
    metadata: { fileName, fileType, fileSizeBytes: buffer.length },
  });

  return dataset;
}

/** List datasets for a workspace. */
export function listDatasets(workspaceId: string): Dataset[] {
  return [...datasets.values()].filter((d) => d.workspaceId === workspaceId);
}

/** Get a single dataset, scoped to workspace. */
export function getDataset(
  datasetId: string,
  workspaceId: string,
): Dataset | undefined {
  const ds = datasets.get(datasetId);
  if (ds && ds.workspaceId !== workspaceId) return undefined;
  return ds;
}

/** Get versions for a dataset. */
export function getDatasetVersions(datasetId: string): DatasetVersion[] {
  return [...versions.values()].filter((v) => v.datasetId === datasetId);
}

/** Update a dataset's status. */
export function updateDatasetStatus(datasetId: string, status: Dataset["status"]): void {
  const ds = datasets.get(datasetId);
  if (ds) {
    ds.status = status;
    ds.updatedAt = new Date().toISOString();
  }
}

// In-memory validation result store.
const validationResults: Map<string, DatasetValidationResult & { ingestion: IngestionResult }> = new Map();

/**
 * Parse and validate a dataset. Stores the result and updates dataset status.
 */
export async function parseAndValidateDataset(
  datasetId: string,
  workspaceId: string,
): Promise<(DatasetValidationResult & { ingestion: IngestionResult }) | null> {
  const ds = getDataset(datasetId, workspaceId);
  if (!ds) return null;

  const storage = getStorage();
  const buffer = await storage.get(ds.storagePath);
  const ingestion = ingestFile(buffer, ds.fileType);

  const result: DatasetValidationResult & { ingestion: IngestionResult } = {
    id: uuid(),
    datasetId,
    workspaceId,
    valid: ingestion.validation.valid,
    rowCount: ingestion.rowCount,
    columns: ingestion.columns,
    errors: ingestion.validation.warnings
      .filter((w) => w.code.startsWith("error."))
      .map((w) => w.message),
    validatedAt: new Date().toISOString(),
    ingestion,
  };

  validationResults.set(datasetId, result);
  updateDatasetStatus(datasetId, ingestion.validation.valid ? "ready" : "error");

  // Audit log.
  logAuditEvent({
    eventType: "dataset.validation_confirmed",
    actorUserId: ds.createdBy,
    workspaceId,
    targetObjectType: "dataset",
    targetObjectId: datasetId,
    success: ingestion.validation.valid,
    metadata: {
      rowCount: ingestion.rowCount,
      columnCount: ingestion.columns.length,
      warningCount: ingestion.validation.warnings.length,
    },
  });

  return result;
}

/** Retrieve a stored validation result. */
export function getValidationResult(
  datasetId: string,
): (DatasetValidationResult & { ingestion: IngestionResult }) | undefined {
  return validationResults.get(datasetId);
}

/**
 * User explicitly confirms a validated dataset, making it eligible for
 * dashboard generation. A dataset cannot be confirmed if it has errors.
 */
export function confirmDataset(
  datasetId: string,
  workspaceId: string,
  userId: string,
): Dataset | null {
  const ds = getDataset(datasetId, workspaceId);
  if (!ds) return null;
  if (ds.status !== "ready") return null; // must be validated first

  ds.confirmedAt = new Date().toISOString();
  ds.updatedAt = ds.confirmedAt;

  logAuditEvent({
    eventType: "dataset.confirmed",
    actorUserId: userId,
    workspaceId,
    targetObjectType: "dataset",
    targetObjectId: datasetId,
    success: true,
  });

  return ds;
}

export class UploadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UploadError";
  }
}
