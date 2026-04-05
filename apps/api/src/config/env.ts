export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 4000),
  appUrl: process.env.APP_URL ?? "http://localhost:3000",

  // Auth
  jwtSecret: process.env.AUTH_SESSION_SECRET ?? "CHANGE_ME_IN_PRODUCTION",
  jwtTtl: process.env.AUTH_TOKEN_TTL ?? "7d",

  // MFA (ready but not fully wired)
  mfaIssuer: process.env.MFA_ISSUER ?? "CAS Generative Dashboard Platform",

  // Database
  databaseUrl: process.env.DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5432/cas_dashboard",

  // Auth registration — disabled by default; enable only in controlled dev environments.
  registrationEnabled: process.env.REGISTRATION_ENABLED === "true",

  // Uploads
  maxUploadSizeMb: Number(process.env.MAX_UPLOAD_SIZE_MB ?? 25),
  allowedUploadTypes: (process.env.ALLOWED_UPLOAD_TYPES ?? "csv,xlsx").split(",") as ("csv" | "xlsx")[],

  // Rate limiting
  rateLimitEnabled: process.env.RATE_LIMIT_ENABLED !== "false",
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS ?? 60_000),
  rateLimitMaxRequests: Number(process.env.RATE_LIMIT_MAX_REQUESTS ?? 100),
  // Stricter limit for auth endpoints (login attempts)
  authRateLimitMax: Number(process.env.AUTH_RATE_LIMIT_MAX ?? 10),

  // Storage
  storageProvider: process.env.STORAGE_PROVIDER ?? "local",
  s3Bucket: process.env.S3_BUCKET ?? "",
  s3Region: process.env.S3_REGION ?? "us-east-1",
  s3Endpoint: process.env.S3_ENDPOINT ?? "",
  s3AccessKeyId: process.env.S3_ACCESS_KEY_ID ?? "",
  s3SecretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? "",
  localStoragePath: process.env.LOCAL_STORAGE_PATH ?? ".data/uploads",
} as const;
