import "dotenv/config";
import "./systemCertificates";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import { createServer } from "http";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerEmailAuthRoutes } from "./emailAuth";
import { remindEndingOffers } from "../proTeam";
import { registerPasswordResetRoutes } from "../passwordReset";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { enforceHttps, isQueueRead, rateLimit, sameOriginForMutations, securityHeaders } from "./security";
import { startPrayerPushScheduler } from "../prayerPush";
import { fireAndForget, startNotificationScheduler } from "../notify";
import { registerStorageProxy } from "./storageProxy";
import { readMedia, sendDailyReports } from "../salonQueue";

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
  // Dans un salon, la TV, le comptoir et tous les clients partagent la même adresse IP (Wi-Fi) :
  // la lecture de la file a donc sa propre limite, plus large.
  const apiLimit = rateLimit({ limit: 120, windowMs: 60 * 1000, keyPrefix: "trpc" });
  const queueLimit = rateLimit({ limit: 1200, windowMs: 60 * 1000, keyPrefix: "salon" });
  app.use("/api/trpc", (req, res, next) => (isQueueRead(req) ? queueLimit : apiLimit)(req, res, next));
  app.get("/api/salon/media/:id", queueLimit, (req, res, next) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) { res.sendStatus(404); return; }
    readMedia(id).then(media => {
      if (!media) { res.sendStatus(404); return; }
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      res.type(media.mime).send(media.data);
    }).catch(next);
  });
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  registerStorageProxy(app);
  registerEmailAuthRoutes(app);
  registerPasswordResetRoutes(app);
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
    startNotificationScheduler();
    setInterval(() => fireAndForget(sendDailyReports(), "salon reports"), 10 * 60_000).unref();
    setInterval(() => fireAndForget(remindEndingOffers(), "offer reminders"), 30 * 60_000).unref();
  });
}

startServer().catch(error => { console.error(error); process.exit(1); });
