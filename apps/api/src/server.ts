import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env.js";
import { authRouter } from "./modules/auth/auth.router.js";
import { workspaceRouter } from "./modules/workspaces/workspace.router.js";
import { datasetRouter } from "./modules/datasets/dataset.router.js";
import { errorHandler } from "./middleware/error.js";

const app = express();

app.use(helmet());
app.use(cors({ origin: env.appUrl }));
app.use(express.json());

// Health check (public).
app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Routes.
app.use("/auth", authRouter);
app.use("/workspaces", workspaceRouter);
app.use("/workspaces", datasetRouter);

// Centralized error handler — must be last.
app.use(errorHandler);

app.listen(env.port, () => {
  console.log(`[CAS API] Running on http://localhost:${env.port}`);
});

export default app;
