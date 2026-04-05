export interface User {
  id: string;
  email: string;
  displayName: string;
  status: UserStatus;
  mfaEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export type UserStatus = "active" | "invited" | "suspended";
