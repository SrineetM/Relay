import { initTRPC, TRPCError } from "@trpc/server";
import { ZodError } from "zod";
import type { RelayDatabase } from "@/server/db/client";

type Context =
  | { userId: string; db: RelayDatabase }
  | { userId: null; db: null };

const t = initTRPC.context<Context>().create({
  errorFormatter({ shape, error }) {
    let message = shape.message;
    if (error.code === "INTERNAL_SERVER_ERROR") {
      message = "Something went wrong. Try again.";
    } else if (error.cause instanceof ZodError) {
      message = "Some request fields are invalid. Check the input and try again.";
    }
    return { ...shape, message, data: { ...shape.data, stack: undefined } };
  },
});

export const router = t.router;
export const authenticatedProcedure = t.procedure.use(({ ctx, next }) => {
  if (ctx.userId === null) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Sign in to continue." });
  }
  return next({ ctx: { userId: ctx.userId, db: ctx.db } });
});
