/**
 * MMIS server entrypoint.
 *
 * Production wiring: boots the backend (DB, providers, engines, AI), mounts the real API
 * router under /api, starts the background incremental-sync worker, and serves the Vite
 * SPA (dev middleware or built static files). No mock endpoints, no fake fallbacks — every
 * response is backed by the real pipeline; failures surface as structured errors.
 */

import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";

import { config } from "./src/server/config";
import { createLogger } from "./src/server/infra/logger";
import { bootstrap } from "./src/server/bootstrap";
import { createRouter } from "./src/server/api/routes";
import { requestLogger, errorMiddleware } from "./src/server/api/http";
import { closeDb } from "./src/server/infra/db/database";

dotenv.config();

const log = createLogger("server");

async function main() {
  const appCtx = bootstrap();

  const server = express();
  server.use(express.json({ limit: config.server.jsonLimit }));
  server.use(express.urlencoded({ limit: config.server.jsonLimit, extended: true }));
  server.use(requestLogger);

  // Real API surface.
  server.use("/api", createRouter(appCtx));
  server.use("/api", errorMiddleware);

  // Background incremental sync worker (offline-first; safe if providers are unreachable).
  appCtx.sync.start();

  // Vite (dev) or static (prod) for the SPA.
  if (!config.server.isProduction) {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });
    server.use(vite.middlewares);
    log.info("Vite development middleware integrated");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    server.use(express.static(distPath));
    server.get("*", (_req, res) => res.sendFile(path.join(distPath, "index.html")));
    log.info("Serving static SPA", { distPath });
  }

  const httpServer = server.listen(config.server.port, config.server.host, () => {
    log.info("MMIS terminal running", { url: `http://localhost:${config.server.port}` });
  });

  const shutdown = (signal: string) => {
    log.info("Shutting down", { signal });
    appCtx.sync.stop();
    httpServer.close(() => {
      closeDb();
      process.exit(0);
    });
    // Force-exit if close hangs.
    setTimeout(() => process.exit(0), 4000).unref();
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

main().catch((err) => {
  log.error("Fatal error starting server", { err: err?.message, stack: err?.stack });
  process.exit(1);
});
