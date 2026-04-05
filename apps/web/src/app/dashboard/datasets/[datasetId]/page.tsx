"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { getToken, getWorkspaceId } from "@/lib/auth";
import { api } from "@/lib/api";
import type { Dataset, DatasetColumn } from "@cas/shared-types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

interface ValidationResponse {
  datasetId: string;
  valid: boolean;
  rowCount: number;
  headers: string[];
  columns: DatasetColumn[];
  errors: string[];
  warnings: Array<{ code: string; message: string }>;
  previewRows: string[][];
  sheetName: string;
}

interface DatasetResponse {
  dataset: Dataset;
}

type PageState = "loading" | "validating" | "review" | "confirming" | "confirmed" | "error";

export default function DatasetReviewPage({
  params,
}: {
  params: Promise<{ datasetId: string }>;
}) {
  const { datasetId } = use(params);
  const router = useRouter();

  const [pageState, setPageState] = useState<PageState>("loading");
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [validation, setValidation] = useState<ValidationResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const token = getToken();
    if (!token) { router.replace("/login"); return; }
    const workspaceId = getWorkspaceId();
    if (!workspaceId) { router.replace("/login"); return; }
    loadDataset(token, workspaceId);
  }, [datasetId, router]);

  async function loadDataset(token: string, workspaceId: string) {
    try {
      // Fetch dataset record.
      const { dataset: ds } = await api<DatasetResponse>(
        `/workspaces/${workspaceId}/datasets/${datasetId}`,
        { token },
      );
      setDataset(ds);

      // If already confirmed, skip straight to confirmed state.
      if (ds.confirmedAt) {
        await loadSchema(token, workspaceId);
        setPageState("confirmed");
        return;
      }

      // Try to load cached schema first.
      try {
        const cached = await api<ValidationResponse>(
          `/workspaces/${workspaceId}/datasets/${datasetId}/schema`,
          { token },
        );
        setValidation(cached);
        setDataset(ds);
        setPageState("review");
        return;
      } catch {
        // Not yet validated — trigger it now.
      }

      setPageState("validating");
      const result = await triggerValidation(token, workspaceId, ds);
      setValidation(result);
      setDataset((prev) => prev ? { ...prev, status: result.valid ? "ready" : "error" } : prev);
      setPageState("review");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load dataset");
      setPageState("error");
    }
  }

  async function loadSchema(token: string, workspaceId: string) {
    const cached = await api<ValidationResponse>(
      `/workspaces/${workspaceId}/datasets/${datasetId}/schema`,
      { token },
    );
    setValidation(cached);
  }

  async function triggerValidation(token: string, workspaceId: string, ds: Dataset): Promise<ValidationResponse> {
    const res = await fetch(
      `${API_URL}/workspaces/${workspaceId}/datasets/${ds.id}/validate`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      },
    );
    if (!res.ok) {
      const body = await res.json();
      throw new Error(body.error ?? "Validation failed");
    }
    return res.json();
  }

  async function handleConfirm() {
    const token = getToken();
    if (!token) { router.replace("/login"); return; }
    const workspaceId = getWorkspaceId();
    if (!workspaceId) { router.replace("/login"); return; }

    setPageState("confirming");
    try {
      const res = await fetch(
        `${API_URL}/workspaces/${workspaceId}/datasets/${datasetId}/confirm`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      if (!res.ok) {
        const body = await res.json();
        throw new Error(body.error ?? "Confirmation failed");
      }
      const { dataset: confirmed } = await res.json();
      setDataset(confirmed);
      setPageState("confirmed");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Confirmation failed");
      setPageState("review");
    }
  }

  // ── Render states ─────────────────────────────────────────────

  if (pageState === "loading" || pageState === "validating") {
    return (
      <div style={styles.page}>
        <button onClick={() => router.push("/dashboard/datasets")} style={styles.backBtn}>
          ← Datasets
        </button>
        <div style={styles.statusCard}>
          <p style={{ margin: 0, color: "#6b7280", fontSize: "0.875rem" }}>
            {pageState === "loading" ? "Loading dataset…" : "Analyzing file and detecting schema…"}
          </p>
        </div>
      </div>
    );
  }

  if (pageState === "error") {
    return (
      <div style={styles.page}>
        <button onClick={() => router.push("/dashboard/datasets")} style={styles.backBtn}>← Datasets</button>
        <div style={{ ...styles.statusCard, background: "#fef2f2", borderColor: "#fecaca" }}>
          <p style={{ margin: 0, color: "#991b1b", fontSize: "0.875rem" }}>{errorMsg}</p>
        </div>
      </div>
    );
  }

  if (!dataset || !validation) return null;

  const isConfirmed = pageState === "confirmed";
  const hasErrors = validation.errors.length > 0;
  const errorWarnings = validation.warnings.filter(w => w.code.startsWith("error."));
  const advisoryWarnings = validation.warnings.filter(w => w.code.startsWith("warn."));

  return (
    <div style={styles.page}>
      <button onClick={() => router.push("/dashboard/datasets")} style={styles.backBtn}>
        ← Datasets
      </button>

      {/* Header */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Dataset Review</h1>
          <p style={styles.subtitle}>Review the detected schema and confirm before generating dashboards.</p>
        </div>
        {isConfirmed ? (
          <span style={{ ...styles.badge, background: "#dcfce7", color: "#166534" }}>
            Confirmed
          </span>
        ) : hasErrors ? (
          <span style={{ ...styles.badge, background: "#fef2f2", color: "#991b1b" }}>
            Validation errors
          </span>
        ) : (
          <span style={{ ...styles.badge, background: "#fef9c3", color: "#713f12" }}>
            Pending confirmation
          </span>
        )}
      </div>

      {/* Trust cues */}
      <div style={styles.trustBar}>
        <TrustItem label="Source file" value={dataset.fileName} />
        <TrustItem label="File type" value={dataset.fileType.toUpperCase()} />
        <TrustItem label="Uploaded" value={new Date(dataset.createdAt).toLocaleString()} />
        <TrustItem label="Rows detected" value={validation.rowCount.toLocaleString()} />
        {validation.sheetName !== "Sheet1" && (
          <TrustItem label="Sheet" value={validation.sheetName} />
        )}
        {isConfirmed && dataset.confirmedAt && (
          <TrustItem label="Confirmed" value={new Date(dataset.confirmedAt).toLocaleString()} />
        )}
      </div>

      <p style={styles.auditNote}>
        All actions on this dataset are logged for audit purposes.
      </p>

      {/* Errors */}
      {errorWarnings.length > 0 && (
        <div style={styles.errorSection}>
          <p style={styles.sectionLabel}>Errors — this dataset cannot be confirmed</p>
          {errorWarnings.map((w, i) => (
            <p key={i} style={styles.errorItem}>{w.message}</p>
          ))}
        </div>
      )}

      {/* Advisory warnings */}
      {advisoryWarnings.length > 0 && (
        <div style={styles.warnSection}>
          <p style={styles.sectionLabel}>Warnings — review before confirming</p>
          {advisoryWarnings.map((w, i) => (
            <p key={i} style={styles.warnItem}>{w.message}</p>
          ))}
        </div>
      )}

      {/* Detected schema */}
      <div style={styles.section}>
        <p style={styles.sectionLabel}>Detected columns ({validation.columns.length})</p>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Column</th>
              <th style={styles.th}>Type</th>
              <th style={styles.th}>Role</th>
              <th style={styles.th}>Nullable</th>
              <th style={styles.th}>Sample values</th>
            </tr>
          </thead>
          <tbody>
            {validation.columns.map((col) => (
              <tr key={col.name}>
                <td style={{ ...styles.td, fontWeight: 500 }}>{col.name}</td>
                <td style={styles.td}>
                  <TypeBadge type={col.detectedType} />
                </td>
                <td style={styles.td}>
                  <span style={styles.roleText}>{col.role}</span>
                </td>
                <td style={styles.td}>
                  <span style={{ color: col.nullable ? "#6b7280" : "#374151" }}>
                    {col.nullable ? "yes" : "no"}
                  </span>
                </td>
                <td style={{ ...styles.td, color: "#6b7280", maxWidth: 200 }}>
                  {col.sampleValues.slice(0, 3).join(", ") || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Preview rows */}
      {validation.previewRows.length > 0 && (
        <div style={styles.section}>
          <p style={styles.sectionLabel}>
            Preview — first {validation.previewRows.length} rows
          </p>
          <div style={styles.previewScroll}>
            <table style={{ ...styles.table, whiteSpace: "nowrap" }}>
              <thead>
                <tr>
                  {validation.headers.map((h) => (
                    <th key={h} style={styles.th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {validation.previewRows.slice(0, 10).map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, j) => (
                      <td key={j} style={styles.td}>{cell || <span style={{ color: "#d1d5db" }}>—</span>}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {validation.rowCount > 10 && (
            <p style={{ marginTop: "0.5rem", fontSize: "0.75rem", color: "#9ca3af" }}>
              Showing 10 of {validation.rowCount.toLocaleString()} rows
            </p>
          )}
        </div>
      )}

      {/* Confirm action */}
      {!isConfirmed && (
        <div style={styles.confirmSection}>
          {!hasErrors ? (
            <>
              <p style={{ margin: "0 0 0.75rem", fontSize: "0.875rem", color: "#374151" }}>
                Once confirmed, this dataset can be used to generate dashboards.
              </p>
              <button
                onClick={handleConfirm}
                disabled={pageState === "confirming"}
                style={styles.confirmBtn}
              >
                {pageState === "confirming" ? "Confirming…" : "Confirm Dataset"}
              </button>
            </>
          ) : (
            <p style={{ margin: 0, fontSize: "0.875rem", color: "#991b1b" }}>
              Fix the errors above before this dataset can be confirmed.
            </p>
          )}
          {errorMsg && <p style={styles.errorItem}>{errorMsg}</p>}
        </div>
      )}

      {isConfirmed && (
        <div style={styles.confirmedSection}>
          <p style={{ margin: "0 0 0.75rem", fontSize: "0.875rem", color: "#166534" }}>
            Dataset confirmed. It is now eligible for dashboard generation.
          </p>
          <button
            onClick={() => router.push("/dashboard")}
            style={styles.confirmBtn}
          >
            Go to Dashboard
          </button>
        </div>
      )}
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────

function TrustItem({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <span style={{ fontSize: "0.6875rem", color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.05em" }}>
        {label}
      </span>
      <span style={{ fontSize: "0.8125rem", color: "#111827", fontWeight: 500 }}>{value}</span>
    </div>
  );
}

const TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  string:  { bg: "#f3f4f6", text: "#374151" },
  number:  { bg: "#dbeafe", text: "#1e40af" },
  date:    { bg: "#d1fae5", text: "#065f46" },
  boolean: { bg: "#fae8ff", text: "#86198f" },
};

function TypeBadge({ type }: { type: string }) {
  const colors = TYPE_COLORS[type] ?? { bg: "#f3f4f6", text: "#374151" };
  return (
    <span style={{
      display: "inline-block",
      padding: "0.125rem 0.4rem",
      borderRadius: 4,
      fontSize: "0.75rem",
      fontWeight: 500,
      background: colors.bg,
      color: colors.text,
    }}>
      {type}
    </span>
  );
}

// ── Styles ────────────────────────────────────────────────────────

const styles: Record<string, React.CSSProperties> = {
  page: {
    padding: "2rem",
    fontFamily: "system-ui, -apple-system, sans-serif",
    maxWidth: 900,
  },
  backBtn: {
    background: "none", border: "none", color: "#6b7280",
    cursor: "pointer", fontSize: "0.8125rem", padding: 0, marginBottom: "1rem",
    display: "block",
  },
  header: {
    display: "flex", justifyContent: "space-between",
    alignItems: "flex-start", marginBottom: "1.25rem",
  },
  title: { margin: 0, fontSize: "1.25rem", color: "#111827" },
  subtitle: { margin: "0.25rem 0 0", fontSize: "0.875rem", color: "#6b7280" },
  badge: {
    display: "inline-block", padding: "0.25rem 0.75rem",
    borderRadius: 9999, fontSize: "0.75rem", fontWeight: 600, flexShrink: 0,
  },
  trustBar: {
    display: "flex", flexWrap: "wrap", gap: "1.5rem",
    padding: "1rem 1.25rem", background: "#f9fafb",
    borderRadius: 8, border: "1px solid #e5e7eb", marginBottom: "0.75rem",
  },
  auditNote: {
    margin: "0 0 1.5rem", fontSize: "0.75rem", color: "#9ca3af",
  },
  section: { marginBottom: "1.75rem" },
  sectionLabel: {
    margin: "0 0 0.5rem", fontSize: "0.75rem",
    fontWeight: 600, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.05em",
  },
  table: { width: "100%", borderCollapse: "collapse", fontSize: "0.8125rem" },
  th: {
    textAlign: "left", padding: "0.5rem 0.75rem",
    borderBottom: "1px solid #e5e7eb", color: "#6b7280", fontWeight: 500, whiteSpace: "nowrap",
  },
  td: {
    padding: "0.5rem 0.75rem",
    borderBottom: "1px solid #f3f4f6", color: "#374151",
  },
  roleText: { fontSize: "0.75rem", color: "#6b7280" },
  previewScroll: { overflowX: "auto", borderRadius: 6, border: "1px solid #e5e7eb" },
  errorSection: {
    padding: "1rem", background: "#fef2f2", borderRadius: 8,
    border: "1px solid #fecaca", marginBottom: "1.25rem",
  },
  warnSection: {
    padding: "1rem", background: "#fffbeb", borderRadius: 8,
    border: "1px solid #fde68a", marginBottom: "1.25rem",
  },
  errorItem: { margin: "0.25rem 0 0", fontSize: "0.8125rem", color: "#991b1b" },
  warnItem: { margin: "0.25rem 0 0", fontSize: "0.8125rem", color: "#92400e" },
  confirmSection: {
    padding: "1.25rem", background: "#f9fafb", borderRadius: 8,
    border: "1px solid #e5e7eb", marginTop: "0.5rem",
  },
  confirmedSection: {
    padding: "1.25rem", background: "#f0fdf4", borderRadius: 8,
    border: "1px solid #bbf7d0", marginTop: "0.5rem",
  },
  confirmBtn: {
    padding: "0.625rem 1.25rem", background: "#111827", color: "#fff",
    border: "none", borderRadius: 6, fontSize: "0.875rem",
    fontWeight: 500, cursor: "pointer",
  },
  statusCard: {
    marginTop: "1rem", padding: "1.25rem", background: "#f9fafb",
    borderRadius: 8, border: "1px solid #e5e7eb",
  },
};
