"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getToken, clearToken, getWorkspaceId } from "@/lib/auth";
import { api } from "@/lib/api";
import type { Dataset } from "@cas/shared-types";

const MAX_SIZE_MB = 25;
const ALLOWED_EXTENSIONS = new Set(["csv", "xlsx"]);

type UploadState = "idle" | "uploading" | "success" | "error";

interface DatasetsResponse {
  datasets: Dataset[];
}

interface UploadResponse {
  dataset: Dataset;
}

export default function DatasetsPage() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    const token = getToken();
    if (!token) { router.replace("/login"); return; }
    const workspaceId = getWorkspaceId();
    if (!workspaceId) { router.replace("/login"); return; }
    loadDatasets(token, workspaceId);
  }, [router]);

  async function loadDatasets(token?: string, wsId?: string) {
    const t = token ?? getToken();
    const w = wsId ?? getWorkspaceId();
    if (!t || !w) return;
    try {
      const data = await api<DatasetsResponse>(
        `/workspaces/${w}/datasets`,
        { token: t },
      );
      setDatasets(data.datasets);
    } catch {
      // Ignore — empty list on error.
    }
  }

  function validateFile(file: File): string | null {
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!ext || !ALLOWED_EXTENSIONS.has(ext)) {
      return "Only CSV and XLSX files are allowed.";
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      return `File exceeds ${MAX_SIZE_MB} MB limit.`;
    }
    return null;
  }

  async function handleUpload(file: File) {
    const validationError = validateFile(file);
    if (validationError) {
      setErrorMsg(validationError);
      setUploadState("error");
      return;
    }

    setUploadState("uploading");
    setErrorMsg("");

    const token = getToken();
    if (!token) { router.replace("/login"); return; }
    const workspaceId = getWorkspaceId();
    if (!workspaceId) { router.replace("/login"); return; }

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"}/workspaces/${workspaceId}/datasets/upload`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        },
      );

      if (!res.ok) {
        const body = await res.json();
        throw new Error(body.error ?? "Upload failed");
      }

      const data = (await res.json()) as UploadResponse;
      setUploadState("success");

      // Navigate to review page immediately.
      router.push(`/dashboard/datasets/${data.dataset.id}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Upload failed");
      setUploadState("error");
    }
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleUpload(file);
    if (fileRef.current) fileRef.current.value = "";
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleUpload(file);
  }

  return (
    <div style={{ padding: "2rem", fontFamily: "system-ui, sans-serif", maxWidth: 800 }}>
      <button onClick={() => router.push("/dashboard")} style={styles.backBtn}>
        &larr; Dashboard
      </button>

      <h1 style={{ margin: "0.5rem 0", fontSize: "1.25rem" }}>Datasets</h1>
      <p style={{ color: "#6b7280", fontSize: "0.875rem", margin: "0 0 1.5rem" }}>
        Upload CSV or XLSX files (max {MAX_SIZE_MB} MB)
      </p>

      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        style={{
          ...styles.dropZone,
          borderColor: dragOver ? "#2563eb" : "#d1d5db",
          background: dragOver ? "#eff6ff" : "#fafafa",
        }}
      >
        {uploadState === "uploading" ? (
          <p style={styles.dropText}>Uploading...</p>
        ) : uploadState === "success" ? (
          <p style={{ ...styles.dropText, color: "#16a34a" }}>Upload successful</p>
        ) : (
          <>
            <p style={styles.dropText}>
              Drag and drop a file here, or{" "}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                style={styles.browseBtn}
              >
                browse
              </button>
            </p>
            <p style={{ margin: 0, fontSize: "0.75rem", color: "#9ca3af" }}>CSV, XLSX</p>
          </>
        )}
        <input
          ref={fileRef}
          type="file"
          accept=".csv,.xlsx"
          onChange={onFileChange}
          style={{ display: "none" }}
        />
      </div>

      {uploadState === "error" && errorMsg && (
        <p style={styles.error}>{errorMsg}</p>
      )}

      {/* Dataset list */}
      {datasets.length > 0 && (
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Name</th>
              <th style={styles.th}>Type</th>
              <th style={styles.th}>Size</th>
              <th style={styles.th}>Status</th>
              <th style={styles.th}>Uploaded</th>
            </tr>
          </thead>
          <tbody>
            {datasets.map((ds) => (
              <tr
                key={ds.id}
                onClick={() => router.push(`/dashboard/datasets/${ds.id}`)}
                style={{ cursor: "pointer" }}
              >
                <td style={styles.td}>{ds.name}</td>
                <td style={styles.td}>{ds.fileType.toUpperCase()}</td>
                <td style={styles.td}>{formatSize(ds.fileSizeBytes)}</td>
                <td style={styles.td}>
                  <span style={{
                    ...styles.badge,
                    background: ds.confirmedAt ? "#dcfce7" : ds.status === "ready" ? "#fef9c3" : ds.status === "error" ? "#fef2f2" : "#f3f4f6",
                    color: ds.confirmedAt ? "#166534" : ds.status === "ready" ? "#713f12" : ds.status === "error" ? "#991b1b" : "#374151",
                  }}>
                    {ds.confirmedAt ? "confirmed" : ds.status}
                  </span>
                </td>
                <td style={styles.td}>{new Date(ds.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const styles: Record<string, React.CSSProperties> = {
  backBtn: {
    background: "none",
    border: "none",
    color: "#6b7280",
    cursor: "pointer",
    fontSize: "0.8125rem",
    padding: 0,
  },
  dropZone: {
    border: "2px dashed #d1d5db",
    borderRadius: 8,
    padding: "2rem",
    textAlign: "center",
    transition: "border-color 0.15s, background 0.15s",
    cursor: "pointer",
  },
  dropText: {
    margin: "0 0 0.25rem",
    fontSize: "0.875rem",
    color: "#374151",
  },
  browseBtn: {
    background: "none",
    border: "none",
    color: "#2563eb",
    cursor: "pointer",
    fontSize: "0.875rem",
    fontWeight: 500,
    textDecoration: "underline",
    padding: 0,
  },
  error: {
    marginTop: "0.75rem",
    padding: "0.5rem 0.75rem",
    background: "#fef2f2",
    color: "#991b1b",
    borderRadius: 6,
    fontSize: "0.8125rem",
  },
  table: {
    width: "100%",
    marginTop: "1.5rem",
    borderCollapse: "collapse",
    fontSize: "0.8125rem",
  },
  th: {
    textAlign: "left",
    padding: "0.5rem 0.75rem",
    borderBottom: "1px solid #e5e7eb",
    color: "#6b7280",
    fontWeight: 500,
  },
  td: {
    padding: "0.5rem 0.75rem",
    borderBottom: "1px solid #f3f4f6",
    color: "#374151",
  },
  badge: {
    display: "inline-block",
    padding: "0.125rem 0.5rem",
    borderRadius: 9999,
    fontSize: "0.75rem",
    fontWeight: 500,
  },
};
