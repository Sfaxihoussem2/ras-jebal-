import "dotenv/config";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import { createServer } from "http";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerEmailAuthRoutes } from "./emailAuth";
import { publicPlatformScript } from "./publicConfig";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { enforceHttps, rateLimit, sameOriginForMutations, securityHeaders } from "./security";
import { startPrayerPushScheduler } from "../prayerPush";
import { registerStorageProxy } from "./storageProxy";

async function startServer() {
  const app = express();
  const server = createServer(app);
  app.set("trust proxy", 1);
  app.use(securityHeaders);
  app.use(enforceHttps);
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ limit: "100kb", extended: true }));
  app.use(sameOriginForMutations);
  app.use("/api/auth", rateLimit({ limit: 10, windowMs: 15 * 60 * 1000, keyPrefix: "auth" }));
  app.use("/api/trpc", rateLimit({ limit: 120, windowMs: 60 * 1000, keyPrefix: "trpc" }));
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  registerStorageProxy(app);
  app.get("/api/platform/config.js", (_req, res) => {
    res.set("Cache-Control", "no-store").type("application/javascript").send(publicPlatformScript());
  });
  registerEmailAuthRoutes(app);
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  app.use((error: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(error);
      return;
    }
    console.error("[HTTP] request failed", error instanceof Error ? error.message : "unknown error");
    res.status(500).json({ error: "Internal server error" });
  });

  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT");
  server.on("error", error => { console.error("Server failed:", error.message); process.exit(1); });
  server.listen(port, "0.0.0.0", () => {
    console.log(`Server listening on port ${port}`);
    startPrayerPushScheduler();
  });
}

startServer().catch(error => { console.error(error); process.exit(1); });
