import dotenv from "dotenv";
import path from "path";

// Load environment variables from .env
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

import app from "./config/app.js";
import logger from "./lib/logger.js";

const parsedPort = Number(process.env.PORT);
const PORT = Number.isInteger(parsedPort) ? parsedPort : 9200;
const HOST = process.env.HOST || "127.0.0.1";

/**
 * Start Express server
 */
async function startServer() {
  try {
    // Start listening on configured port
    const server = app.listen(PORT, HOST, () => {
      logger.info(`🚀 Stellar Backend API listening on http://${HOST}:${PORT}`);
      logger.info(`📡 Environment: ${process.env.NODE_ENV || "development"}`);
      logger.info(`♻️  Health check available at http://${HOST}:${PORT}/health`);
    });

    // Graceful shutdown
    const shutdown = (signal: string) => {
      logger.info(`\n⏹️  ${signal} received, shutting down gracefully...`);

      server.close(() => {
        logger.info("✅ Server closed");
        process.exit(0);
      });

      // Force shutdown after 10 seconds
      setTimeout(() => {
        logger.error("⚠️  Force shutdown after 10 seconds");
        process.exit(1);
      }, 10000);
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));

    // Unhandled rejection
    process.on("unhandledRejection", (reason, promise) => {
      logger.error("Unhandled Rejection at:", promise, "reason:", reason);
    });

    // Uncaught exception
    process.on("uncaughtException", (error) => {
      logger.error("Uncaught Exception:", error);
      process.exit(1);
    });
  } catch (error) {
    logger.error("Failed to start server:", error);
    process.exit(1);
  }
}

// Only start server if this is the main module (ESM-compatible)
const isMain = import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  startServer();
}

export default startServer;



// === ROTAS DE CÁPSULAS E ABSORÇÃO ===

app.get("/api/v1/capsules", (_req, res) => { res.json([]); });

app.post("/api/v1/capsules", (req, res) => { res.json({ id: Date.now(), ...req.body }); });

app.get("/api/v1/avatarpro/status", (_req, res) => { res.json({ pas: 0.5, level: "Draft" }); });

app.post("/api/v1/avatarpro/absorption-feedback", (req, res) => { 

  const prev = req.body.pas_previous || 0.5;

  const delta = req.body.gesture_feedback === "right" ? 0.03 : -0.04;

  res.json({ pas_new: Math.max(0, Math.min(0.99, prev + delta)), learning_outcome: req.body.gesture_feedback === "right" ? "reinforced" : "corrected" });

});

