import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { parse as parseCookieHeader } from "cookie";
import type { User } from "../../drizzle/schema";
import { COOKIE_NAME } from "@shared/const";
import { authenticateEmailSession } from "./emailAuth";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
};

export async function createContext(opts: CreateExpressContextOptions): Promise<TrpcContext> {
  let user: User | null = null;
  try {
    const cookies = parseCookieHeader(opts.req.headers.cookie ?? "");
    user = await authenticateEmailSession(cookies[COOKIE_NAME]);
  } catch {
    user = null;
  }
  return { req: opts.req, res: opts.res, user };
}
