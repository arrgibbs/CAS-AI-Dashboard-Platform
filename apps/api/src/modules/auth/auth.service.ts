import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { env } from "../../config/env.js";

export interface TokenPayload extends JWTPayload {
  sub: string; // userId
  email: string;
}

const secret = new TextEncoder().encode(env.jwtSecret);

function parseTtl(ttl: string): string {
  // jose accepts strings like "7d", "2h", etc.
  return ttl;
}

export async function signToken(userId: string, email: string): Promise<string> {
  return new SignJWT({ email } satisfies Partial<TokenPayload>)
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(parseTtl(env.jwtTtl))
    .sign(secret);
}

export async function verifyToken(token: string): Promise<TokenPayload> {
  const { payload } = await jwtVerify(token, secret);
  if (!payload.sub || !payload.email) {
    throw new Error("Invalid token payload");
  }
  return payload as TokenPayload;
}

/**
 * MFA hook — placeholder for future implementation.
 * Returns true when MFA is not required or has been satisfied.
 * When real MFA is added, this will check the TOTP/WebAuthn challenge.
 */
export function isMfaSatisfied(_userId: string, _mfaToken?: string): boolean {
  // MVP: MFA not enforced yet. Architecture is ready — this function
  // will be called after password verification to gate token issuance.
  return true;
}
