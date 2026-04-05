import type { StorageAdapter } from "./storage.adapter.js";
import { LocalStorageAdapter } from "./local.adapter.js";
import { env } from "../../config/env.js";

export type { StorageAdapter } from "./storage.adapter.js";
export { buildDatasetPath } from "./storage.adapter.js";

let _instance: StorageAdapter | null = null;

/**
 * Returns the singleton storage adapter.
 * MVP uses local filesystem; swap for S3 adapter when ready.
 */
export function getStorage(): StorageAdapter {
  if (!_instance) {
    if (env.storageProvider === "s3") {
      // Placeholder — S3 adapter will be implemented when needed.
      // For now, fall back to local so the app always starts.
      console.warn("[Storage] S3 provider selected but not yet implemented. Using local storage.");
    }
    _instance = new LocalStorageAdapter();
  }
  return _instance;
}
