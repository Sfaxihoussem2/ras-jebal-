import type { NextFunction, Request, RequestHandler, Response } from "express";

type Bucket = { startedAt: number; count: number };

const buckets = new Map<string, Bucket>();

function clientAddress(req: Request): string {
  return req.ip || req.socket.remoteAddress || "unknown";
}

export function rateLimit(options: {
  limit: number;
  windowMs: number;
  keyPrefix: string;
}): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const key = `${options.keyPrefix}:${clientAddress(req)}`;
    const current = buckets.get(key);
    const bucket = !current || now - current.startedAt >= options.windowMs
      ? { startedAt: now, count: 0 }
      : current;

    bucket.count += 1;
    buckets.set(key, bucket);

    res.setHeader("X-RateLimit-Limit", String(options.limit));
    res.setHeader("X-RateLimit-Remaining", String(Math.max(0, options.limit - bucket.count)));

    if (bucket.count > options.limit) {
      res.setHeader("Retry-After", String(Math.ceil((options.windowMs - (now - bucket.startedAt)) / 1000)));
      res.status(429).json({ error: "Too many requests" });
      return;
    }

    next();
  };
}

/** Lectures répétées de la file d'attente d'un salon (page client, ticket, écran TV, comptoir). */
export function isQueueRead(req: Pick<Request, "method" | "path">) {
  return req.method === "GET" && /^\/salon\.(page|ticket|board|queue)((,|%2C)salon\.(page|ticket|board|queue))*$/i.test(req.path);
}

export function securityHeaders(_req: Request, res: Response, next: NextFunction) {
  const isDevelopment = process.env.NODE_ENV !== "production";
  const scriptSources = isDevelopment ? "'self' 'unsafe-inline' https:" : "'self' https:";
  const connectSources = isDevelopment ? "'self' ws: wss: https:" : "'self' https:";
  res.setHeader("Content-Security-Policy", `default-src 'self'; base-uri 'self'; frame-ancestors 'none'; object-src 'none'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline' https:; font-src 'self' data: https://fonts.gstatic.com; worker-src 'self' blob:; frame-src 'self' https://www.youtube-nocookie.com; script-src ${scriptSources}; connect-src ${connectSources}; form-action 'self' https:`);
  res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(self)");
  next();
}

export function enforceHttps(req: Request, res: Response, next: NextFunction) {
  if (process.env.NODE_ENV !== "production") {
    next();
    return;
  }

  const forwardedProtocol = req.get("x-forwarded-proto");
  const isHttps = req.secure || forwardedProtocol === "https";
  if (!isHttps) {
    res.redirect(308, `https://${req.get("host")}${req.originalUrl}`);
    return;
  }
  next();
}

export function sameOriginForMutations(req: Request, res: Response, next: NextFunction) {
  if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") {
    next();
    return;
  }

  const origin = req.get("origin");
  if (!origin) {
    next();
    return;
  }

  const configured = (process.env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map(value => value.trim())
    .filter(Boolean);
  const requestOrigin = `${req.protocol}://${req.get("host")}`;
  if (origin === requestOrigin || configured.includes(origin)) {
    next();
    return;
  }

  res.status(403).json({ error: "Cross-origin request blocked" });
}
