/**
 * File parser service.
 *
 * Parses CSV and XLSX buffers into a uniform tabular representation:
 * an array of headers and an array of row arrays (string[][]).
 */
import { parse } from "csv-parse/sync";
import * as XLSX from "xlsx";
import type { DatasetFileType } from "@cas/shared-types";

export interface ParsedSheet {
  sheetName: string;
  headers: string[];
  rows: string[][];
}

export interface ParseResult {
  sheets: ParsedSheet[];
}

/**
 * Parse a file buffer based on its type.
 * CSV files produce a single sheet; XLSX files may produce multiple.
 */
export function parseFile(buffer: Buffer, fileType: DatasetFileType): ParseResult {
  switch (fileType) {
    case "csv":
      return parseCsv(buffer);
    case "xlsx":
      return parseXlsx(buffer);
  }
}

function parseCsv(buffer: Buffer): ParseResult {
  const content = buffer.toString("utf-8").trim();
  if (!content) {
    return { sheets: [{ sheetName: "Sheet1", headers: [], rows: [] }] };
  }

  const records: string[][] = parse(content, {
    relax_column_count: true,
    skip_empty_lines: true,
    trim: true,
  });

  if (records.length === 0) {
    return { sheets: [{ sheetName: "Sheet1", headers: [], rows: [] }] };
  }

  const [headers, ...rows] = records;
  return {
    sheets: [{ sheetName: "Sheet1", headers: headers ?? [], rows }],
  };
}

function parseXlsx(buffer: Buffer): ParseResult {
  const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true });
  const sheets: ParsedSheet[] = [];

  for (const sheetName of workbook.SheetNames) {
    const worksheet = workbook.Sheets[sheetName];
    if (!worksheet) continue;

    // Convert to array-of-arrays with raw values.
    const raw: unknown[][] = XLSX.utils.sheet_to_json(worksheet, {
      header: 1,
      defval: "",
      rawNumbers: false,
    });

    if (raw.length === 0) {
      sheets.push({ sheetName, headers: [], rows: [] });
      continue;
    }

    const headers = (raw[0] ?? []).map((h) => String(h).trim());
    const rows = raw.slice(1).map((row) =>
      row.map((cell) => {
        if (cell instanceof Date) return cell.toISOString();
        if (cell === null || cell === undefined) return "";
        return String(cell).trim();
      }),
    );

    sheets.push({ sheetName, headers, rows });
  }

  return { sheets };
}
