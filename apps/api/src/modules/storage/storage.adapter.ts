/**
 * Storage adapter abstraction.
 *
 * MVP ships with a local-filesystem adapter. The interface is designed so an
 * S3-compatible adapter can be swapped in without changing calling code.
 */
export interface StorageAdapter {
  /** Write a file buffer to storage. Returns the canonical storage path. */
  put(path: string, data: Buffer): Promise<string>;

  /** Read a file from storage. */
  get(path: string): Promise<Buffer>;

  /** Delete a file from storage. */
  delete(path: string): Promise<void>;

  /** Check whether a file exists. */
  exists(path: string): Promise<boolean>;
}

/**
 * Build a workspace-scoped storage path.
 * Format: {workspaceId}/datasets/{datasetId}/{fileName}
 *
 * This ensures every file lives under its owning workspace's prefix,
 * preventing cross-tenant access at the storage layer.
 */
export function buildDatasetPath(
  workspaceId: string,
  datasetId: string,
  fileName: string,
): string {
  return `${workspaceId}/datasets/${datasetId}/${fileName}`;
}
