import { mkdir, readFile, writeFile, unlink, access } from "fs/promises";
import { dirname, join, resolve } from "path";
import type { StorageAdapter } from "./storage.adapter.js";
import { env } from "../../config/env.js";

/**
 * Local filesystem storage adapter.
 * Files are stored under the configured localStoragePath, scoped by the
 * logical path passed by the caller (which includes workspaceId).
 */
export class LocalStorageAdapter implements StorageAdapter {
  private root: string;

  constructor() {
    this.root = resolve(env.localStoragePath);
  }

  private fullPath(path: string): string {
    return join(this.root, path);
  }

  async put(path: string, data: Buffer): Promise<string> {
    const dest = this.fullPath(path);
    await mkdir(dirname(dest), { recursive: true });
    await writeFile(dest, data);
    return path;
  }

  async get(path: string): Promise<Buffer> {
    return readFile(this.fullPath(path));
  }

  async delete(path: string): Promise<void> {
    await unlink(this.fullPath(path));
  }

  async exists(path: string): Promise<boolean> {
    try {
      await access(this.fullPath(path));
      return true;
    } catch {
      return false;
    }
  }
}
