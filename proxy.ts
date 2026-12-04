import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, publishableKey } = getSupabaseConfig();

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }

        const refreshed = NextResponse.next({ request });
        for (const cookie of response.cookies.getAll()) {
          refreshed.cookies.set(cookie);
        }
        for (const { name, value, options } of cookiesToSet) {
          refreshed.cookies.set(name, value, options);
        }
        for (const [name, value] of Object.entries(headers)) {
          refreshed.headers.set(name, value);
        }
        response = refreshed;
      },
    },
  });

  await supabase.auth.getClaims();
  return response;
}

export const config = {
  matcher: ["/login", "/signup", "/workspace/:path*", "/briefs/:path*", "/api/trpc/:path*"],
};
