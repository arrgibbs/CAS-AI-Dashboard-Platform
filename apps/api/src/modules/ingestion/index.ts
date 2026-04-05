/**
 * Ingestion module — coordinates parsing, schema detection, and validation.
 *
 * This is the main entry point other modules call to process an uploaded file.
 */
import type { DatasetFileType, DatasetColumn } from "@cas/shared-types";
import { parseFile, type ParsedSheet } from "./parser.service.js";
import { detectSchema } from "./schema.service.js";
import { validateSheet, type ValidationWarning } from "./validation.service.js";

const PREVIEW_ROWS = 20;

export interface IngestionResult {
  sheetName: string;
  headers: string[];
  columns: DatasetColumn[];
  rowCount: number;
  previewRows: string[][];
  validation: {
    valid: boolean;
    warnings: ValidationWarning[];
  };
}

/**
 * Parse, detect schema, validate, and return structured results.
 *
 * For XLSX files with multiple sheets, processes the first sheet by default.
 * A specific sheet index can be requested.
 */
export function ingestFile(
  buffer: Buffer,
  fileType: DatasetFileType,
  sheetIndex = 0,
): IngestionResult {
  const parseResult = parseFile(buffer, fileType);

  if (parseResult.sheets.length === 0) {
    return emptyResult("Sheet1");
  }

  const sheet = parseResult.sheets[Math.min(sheetIndex, parseResult.sheets.length - 1)] as ParsedSheet;

  if (sheet.headers.length === 0) {
    return emptyResult(sheet.sheetName);
  }

  const columns = detectSchema(sheet.headers, sheet.rows);
  const validation = validateSheet(sheet.headers, sheet.rows, columns);

  return {
    sheetName: sheet.sheetName,
    headers: sheet.headers,
    columns,
    rowCount: sheet.rows.length,
    previewRows: sheet.rows.slice(0, PREVIEW_ROWS),
    validation: {
      valid: validation.valid,
      warnings: validation.warnings,
    },
  };
}

/** List available sheet names for an XLSX file. */
export function listSheets(buffer: Buffer, fileType: DatasetFileType): string[] {
  const parseResult = parseFile(buffer, fileType);
  return parseResult.sheets.map((s) => s.sheetName);
}

function emptyResult(sheetName: string): IngestionResult {
  return {
    sheetName,
    headers: [],
    columns: [],
    rowCount: 0,
    previewRows: [],
    validation: {
      valid: false,
      warnings: [{ code: "error.empty_file", message: "File contains no data or headers." }],
    },
  };
}
