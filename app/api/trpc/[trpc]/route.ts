import { TRPCError } from "@trpc/server";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { createClient } from "@/lib/supabase/server";
import { appRouter } from "@/server/api/root";
import { db } from "@/server/db/client";

export const dynamic = "force-dynamic";

function handler(request: Request) {
  return fetchRequestHandler({
    endpoint: "/api/trpc",
    req: request,
    router: appRouter,
    async createContext() {
      const supabase = await createClient();
      const { data, error } = await supabase.auth.getUser();
      if (error?.status && error.status >= 500) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      }
      return { userId: error ? null : data.user?.id ?? null, db };
    },
    responseMeta() {
      return { headers: { "Cache-Control": "private, no-store" } };
    },
  });
}

export { handler as GET, handler as POST };
