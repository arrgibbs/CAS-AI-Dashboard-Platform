import type { User } from "@cas/shared-types";
import bcrypt from "bcryptjs";
import { v4 as uuid } from "uuid";

// Backend-only user record (includes password hash — never sent to client).
export interface UserRecord extends User {
  passwordHash: string;
  mfaSecret: string | null;
}

// In-memory store for MVP — swap for PostgreSQL later.
const users: Map<string, UserRecord> = new Map();

// Seed a demo admin so the login flow works out of the box.
const SEED_ID = "00000000-0000-0000-0000-000000000001";
users.set(SEED_ID, {
  id: SEED_ID,
  email: "admin@cas.local",
  displayName: "CAS Admin",
  status: "active",
  mfaEnabled: false,
  passwordHash: bcrypt.hashSync("admin123", 12),
  mfaSecret: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

export function findUserByEmail(email: string): UserRecord | undefined {
  for (const u of users.values()) {
    if (u.email === email) return u;
  }
  return undefined;
}

export function findUserById(id: string): UserRecord | undefined {
  return users.get(id);
}

export async function createUser(
  email: string,
  displayName: string,
  password: string,
): Promise<UserRecord> {
  if (findUserByEmail(email)) {
    throw new Error("Email already registered");
  }
  const now = new Date().toISOString();
  const record: UserRecord = {
    id: uuid(),
    email,
    displayName,
    status: "active",
    mfaEnabled: false,
    passwordHash: await bcrypt.hash(password, 12),
    mfaSecret: null,
    createdAt: now,
    updatedAt: now,
  };
  users.set(record.id, record);
  return record;
}

export async function verifyPassword(record: UserRecord, password: string): Promise<boolean> {
  return bcrypt.compare(password, record.passwordHash);
}

/** Strip sensitive fields before sending to client. */
export function toPublicUser(record: UserRecord): User {
  return {
    id: record.id,
    email: record.email,
    displayName: record.displayName,
    status: record.status,
    mfaEnabled: record.mfaEnabled,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}
