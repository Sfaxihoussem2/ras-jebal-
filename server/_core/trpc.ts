import { NOT_ADMIN_ERR_MSG, UNAUTHED_ERR_MSG } from '@shared/const';
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { auditDetail, auditTarget, writeAudit } from "../audit";
import type { TrpcContext } from "./context";

const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
});

export const router = t.router;
export const publicProcedure = t.procedure;

const requireUser = t.middleware(async opts => {
  const { ctx, next } = opts;

  if (!ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  }

  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

export const protectedProcedure = t.procedure.use(requireUser);

/** Inscrit au journal chaque modification réussie de l'équipe. Une panne du journal ne bloque jamais l'opération. */
const audited = t.middleware(async ({ ctx, next, type, path, getRawInput }) => {
  if (type !== "mutation" || !ctx.user) return next();
  const quiet = (error: unknown) => { console.warn("[Audit]", path, error instanceof Error ? error.message : error); return null; };
  const raw = await getRawInput(); const input = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const target = await auditTarget(path, input).catch(quiet);
  const result = await next();
  if (result.ok) await writeAudit(ctx.user, path, target, auditDetail(input)).catch(quiet);
  return result;
});

export const adminProcedure = t.procedure.use(
  t.middleware(async opts => {
    const { ctx, next } = opts;

    if (!ctx.user || ctx.user.role !== 'admin') {
      throw new TRPCError({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
    }

    return next({
      ctx: {
        ...ctx,
        user: ctx.user,
      },
    });
  }),
).use(audited);

export const moderatorProcedure = t.procedure.use(
  t.middleware(async opts => {
    const { ctx, next } = opts;
    if (!ctx.user || !["moderator", "admin"].includes(ctx.user.role)) {
      throw new TRPCError({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
    }
    return next({ ctx: { ...ctx, user: ctx.user } });
  }),
).use(audited);
