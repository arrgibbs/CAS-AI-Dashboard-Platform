/**
 * Dataset validation service.
 *
 * Produces structured warnings/errors about data quality.
 * Validation is advisory — it does not reject the file,
 * but surfaces issues for the user to review before confirming.
 */
import type { DatasetColumn } from "@cas/shared-types";

export interface ValidationWarning {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface ValidationResult {
  valid: boolean;
  rowCount: number;
  warnings: ValidationWarning[];
}

/**
 * Run all validation checks against a parsed sheet.
 */
export function validateSheet(
  headers: string[],
  rows: string[][],
  columns: DatasetColumn[],
): ValidationResult {
  const warnings: ValidationWarning[] = [];

  checkEmptyFile(headers, rows, warnings);
  checkDuplicateHeaders(headers, warnings);
  checkMalformedRows(headers, rows, warnings);
  checkAmbiguousTypes(columns, warnings);
  checkAllNullColumns(headers, rows, warnings);

  return {
    valid: warnings.every((w) => !w.code.startsWith("error.")),
    rowCount: rows.length,
    warnings,
  };
}

// ── Individual checks ───────────────────────────────────────────

function checkEmptyFile(
  headers: string[],
  rows: string[][],
  warnings: ValidationWarning[],
): void {
  if (headers.length === 0) {
    warnings.push({
      code: "error.empty_file",
      message: "File contains no data or headers.",
    });
    return;
  }
  if (rows.length === 0) {
    warnings.push({
      code: "warn.no_data_rows",
      message: "File has headers but no data rows.",
    });
  }
}

function checkDuplicateHeaders(
  headers: string[],
  warnings: ValidationWarning[],
): void {
  const seen = new Map<string, number>();
  const dupes: string[] = [];

  for (const h of headers) {
    const lower = h.toLowerCase();
    const count = (seen.get(lower) ?? 0) + 1;
    seen.set(lower, count);
    if (count === 2) dupes.push(h);
  }

  if (dupes.length > 0) {
    warnings.push({
      code: "warn.duplicate_headers",
      message: `Duplicate column names detected: ${dupes.join(", ")}`,
      details: { duplicates: dupes },
    });
  }
}

function checkMalformedRows(
  headers: string[],
  rows: string[][],
  warnings: ValidationWarning[],
): void {
  const expectedCols = headers.length;
  let shortCount = 0;
  let longCount = 0;
  const sampleBadRows: number[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    if (row.length < expectedCols) {
      shortCount++;
      if (sampleBadRows.length < 5) sampleBadRows.push(i + 2); // +2 for 1-indexed + header row
    } else if (row.length > expectedCols) {
      longCount++;
      if (sampleBadRows.length < 5) sampleBadRows.push(i + 2);
    }
  }

  if (shortCount > 0) {
    warnings.push({
      code: "warn.short_rows",
      message: `${shortCount} row(s) have fewer columns than headers (expected ${expectedCols}).`,
      details: { count: shortCount, sampleRows: sampleBadRows },
    });
  }

  if (longCount > 0) {
    warnings.push({
      code: "warn.long_rows",
      message: `${longCount} row(s) have more columns than headers (expected ${expectedCols}).`,
      details: { count: longCount, sampleRows: sampleBadRows },
    });
  }
}

function checkAmbiguousTypes(
  columns: DatasetColumn[],
  warnings: ValidationWarning[],
): void {
  // A column is "ambiguous" if it was detected as string but its name
  // strongly suggests it should be numeric or date.
  const NUMERIC_NAMES = /\b(score|count|total|amount|price|cost|rate|percent|value|quantity|budget)\b/i;
  const DATE_NAMES = /\b(date|time|timestamp|created|updated)\b/i;

  for (const col of columns) {
    if (col.detectedType === "string" && NUMERIC_NAMES.test(col.name)) {
      warnings.push({
        code: "warn.ambiguous_type",
        message: `Column "${col.name}" looks numeric by name but detected as string. Review sample values.`,
        details: { column: col.name, detectedType: col.detectedType, samples: col.sampleValues },
      });
    }
    if (col.detectedType === "string" && DATE_NAMES.test(col.name)) {
      warnings.push({
        code: "warn.ambiguous_type",
        message: `Column "${col.name}" looks like a date by name but detected as string. Review sample values.`,
        details: { column: col.name, detectedType: col.detectedType, samples: col.sampleValues },
      });
    }
  }
}

function checkAllNullColumns(
  headers: string[],
  rows: string[][],
  warnings: ValidationWarning[],
): void {
  for (let colIdx = 0; colIdx < headers.length; colIdx++) {
    const allEmpty = rows.every((row) => (row[colIdx] ?? "") === "");
    if (allEmpty && rows.length > 0) {
      warnings.push({
        code: "warn.empty_column",
        message: `Column "${headers[colIdx]}" is entirely empty.`,
        details: { column: headers[colIdx] },
      });
    }
  }
}
