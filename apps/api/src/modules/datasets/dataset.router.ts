import { Router } from "express";
import multer from "multer";
import { requireAuth } from "../../middleware/auth.js";
import { requirePermissions } from "../../middleware/rbac.js";
import { env } from "../../config/env.js";
import {
  uploadDataset,
  listDatasets,
  getDataset,
  parseAndValidateDataset,
  getValidationResult,
  confirmDataset,
  UploadError,
} from "./dataset.service.js";
import { logAuditEvent } from "../audit/audit.service.js";
import { apiLimiter } from "../../middleware/rate-limit.js";

export const datasetRouter = Router();

// Multer: store in memory buffer, enforce size limit.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.maxUploadSizeMb * 1024 * 1024 },
});

/**
 * POST /workspaces/:workspaceId/datasets/upload
 * Multipart form with a single file field named "file".
 */
datasetRouter.post(
  "/:workspaceId/datasets/upload",
  apiLimiter,
  requireAuth,
  requirePermissions("datasets:upload"),
  upload.single("file"),
  async (req, res) => {
    const workspaceId = req.params.workspaceId as string;
    const file = req.file;

    if (!file) {
      res.status(400).json({ error: "No file provided" });
      return;
    }

    try {
      const dataset = await uploadDataset({
        workspaceId,
        userId: req.userId!,
        fileName: file.originalname,
        mimeType: file.mimetype,
        buffer: file.buffer,
      });

      // Auto-run parsing + validation immediately after upload.
      // This is fire-and-forget — the review page can poll or call /validate.
      parseAndValidateDataset(dataset.id, workspaceId).catch((err) => {
        console.error(`[Dataset] Auto-validation failed for ${dataset.id}:`, err);
      });

      res.status(201).json({ dataset });
    } catch (err) {
      if (err instanceof UploadError) {
        logAuditEvent({
          eventType: "dataset.upload",
          actorUserId: req.userId!,
          workspaceId,
          success: false,
          metadata: { reason: err.message, fileName: file.originalname },
        });
        res.status(422).json({ error: err.message });
        return;
      }
      throw err;
    }
  },
);

/**
 * GET /workspaces/:workspaceId/datasets
 */
datasetRouter.get(
  "/:workspaceId/datasets",
  requireAuth,
  requirePermissions("datasets:upload"),
  (req, res) => {
    const datasets = listDatasets(req.params.workspaceId as string);
    res.json({ datasets });
  },
);

/**
 * GET /workspaces/:workspaceId/datasets/:datasetId
 */
datasetRouter.get(
  "/:workspaceId/datasets/:datasetId",
  requireAuth,
  requirePermissions("datasets:upload"),
  (req, res) => {
    const dataset = getDataset(
      req.params.datasetId as string,
      req.params.workspaceId as string,
    );
    if (!dataset) {
      res.status(404).json({ error: "Dataset not found" });
      return;
    }
    res.json({ dataset });
  },
);

/**
 * POST /workspaces/:workspaceId/datasets/:datasetId/validate
 * Triggers parsing, schema detection, and validation.
 */
datasetRouter.post(
  "/:workspaceId/datasets/:datasetId/validate",
  requireAuth,
  requirePermissions("datasets:validate"),
  async (req, res) => {
    const workspaceId = req.params.workspaceId as string;
    const datasetId = req.params.datasetId as string;

    const result = await parseAndValidateDataset(datasetId, workspaceId);
    if (!result) {
      res.status(404).json({ error: "Dataset not found" });
      return;
    }

    res.json({
      datasetId,
      valid: result.valid,
      rowCount: result.rowCount,
      columns: result.columns,
      errors: result.errors,
      warnings: result.ingestion.validation.warnings,
      previewRows: result.ingestion.previewRows,
      headers: result.ingestion.headers,
      sheetName: result.ingestion.sheetName,
    });
  },
);

/**
 * GET /workspaces/:workspaceId/datasets/:datasetId/schema
 * Returns the cached validation/schema result.
 */
datasetRouter.get(
  "/:workspaceId/datasets/:datasetId/schema",
  requireAuth,
  requirePermissions("datasets:upload"),
  (req, res) => {
    const result = getValidationResult(req.params.datasetId as string);
    if (!result) {
      res.status(404).json({ error: "Dataset has not been validated yet" });
      return;
    }

    res.json({
      datasetId: req.params.datasetId,
      valid: result.valid,
      rowCount: result.rowCount,
      columns: result.columns,
      errors: result.errors,
      warnings: result.ingestion.validation.warnings,
      previewRows: result.ingestion.previewRows,
      headers: result.ingestion.headers,
    });
  },
);

/**
 * POST /workspaces/:workspaceId/datasets/:datasetId/confirm
 * User explicitly confirms a validated dataset for dashboard generation.
 */
datasetRouter.post(
  "/:workspaceId/datasets/:datasetId/confirm",
  requireAuth,
  requirePermissions("datasets:validate"),
  (req, res) => {
    const workspaceId = req.params.workspaceId as string;
    const datasetId = req.params.datasetId as string;

    const dataset = confirmDataset(datasetId, workspaceId, req.userId!);

    if (!dataset) {
      const existing = getDataset(datasetId, workspaceId);
      if (!existing) {
        res.status(404).json({ error: "Dataset not found" });
        return;
      }
      res.status(409).json({
        error: "Dataset cannot be confirmed. It must be successfully validated first.",
        status: existing.status,
      });
      return;
    }

    res.json({ dataset });
  },
);
