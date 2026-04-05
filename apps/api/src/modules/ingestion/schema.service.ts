/**
 * Schema detection service.
 *
 * Analyzes parsed tabular data to detect column types and roles.
 * Uses heuristic sampling — not exhaustive — suitable for MVP.
 */
import type { DatasetColumn } from "@cas/shared-types";

const MAX_SAMPLE = 100;
const SAMPLE_VALUES_COUNT = 5;

type DetectedType = DatasetColumn["detectedType"];
type DetectedRole = DatasetColumn["role"];

/**
 * Detect schema for a set of headers and rows.
 */
export function detectSchema(
  headers: string[],
  rows: string[][],
): DatasetColumn[] {
  return headers.map((name, colIdx) => {
    const values = sampleColumn(rows, colIdx);
    const nonEmpty = values.filter((v) => v !== "");

    const detectedType = detectType(nonEmpty);
    const role = detectRole(name, detectedType);
    const nullable = values.length > nonEmpty.length;

    return {
      name,
      detectedType,
      role,
      nullable,
      sampleValues: nonEmpty.slice(0, SAMPLE_VALUES_COUNT),
    };
  });
}

function sampleColumn(rows: string[][], colIdx: number): string[] {
  const sampled = rows.slice(0, MAX_SAMPLE);
  return sampled.map((row) => row[colIdx] ?? "");
}

// ── Type detection ──────────────────────────────────────────────

function detectType(values: string[]): DetectedType {
  if (values.length === 0) return "string";

  let numCount = 0;
  let dateCount = 0;
  let boolCount = 0;

  for (const v of values) {
    if (isBoolean(v)) boolCount++;
    else if (isNumeric(v)) numCount++;
    else if (isDate(v)) dateCount++;
  }

  const total = values.length;
  const threshold = 0.8;

  // Check in order of specificity.
  if (boolCount / total >= threshold) return "boolean";
  if (dateCount / total >= threshold) return "date";
  if (numCount / total >= threshold) return "number";
  return "string";
}

function isNumeric(v: string): boolean {
  if (v === "") return false;
  // Allow commas as thousands separators, currency symbols, percentages.
  const cleaned = v.replace(/[$€£¥,]/g, "").replace(/%$/, "").trim();
  return cleaned !== "" && !isNaN(Number(cleaned));
}

function isDate(v: string): boolean {
  if (v === "" || v.length < 6) return false;

  // ISO format (from XLSX date serialization).
  if (/^\d{4}-\d{2}-\d{2}/.test(v)) {
    return !isNaN(Date.parse(v));
  }

  // Common US/EU formats.
  if (/^\d{1,2}[/\-\.]\d{1,2}[/\-\.]\d{2,4}$/.test(v)) {
    return !isNaN(Date.parse(v));
  }

  return false;
}

function isBoolean(v: string): boolean {
  const lower = v.toLowerCase();
  return ["true", "false", "yes", "no", "1", "0"].includes(lower);
}

// ── Role detection ──────────────────────────────────────────────

const DATE_PATTERNS = /\b(date|time|timestamp|created|updated|at|on|when|year|month|day)\b/i;
const MEASURE_PATTERNS = /\b(score|count|total|amount|sum|avg|average|price|cost|rate|percent|pct|risk|value|revenue|quantity|num|number|size|weight|volume|duration|hours|minutes|budget)\b/i;
const ID_PATTERNS = /\b(id|uuid|key|code|sku|ref|identifier)\b/i;

function detectRole(name: string, type: DetectedType): DetectedRole {
  const n = name.toLowerCase();

  if (ID_PATTERNS.test(n)) return "identifier";
  if (type === "date" || DATE_PATTERNS.test(n)) return "date";
  if (type === "number" && MEASURE_PATTERNS.test(n)) return "measure";
  if (type === "number") return "measure";
  if (type === "string") return "dimension";
  if (type === "boolean") return "dimension";

  return "unknown";
}
