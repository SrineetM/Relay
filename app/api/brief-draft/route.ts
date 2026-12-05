import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { briefLimits } from "@/lib/briefs/contracts";
import { requestGroqDraft } from "@/lib/briefs/groq-draft";

const input = z.object({ note: z.string().trim().min(1).max(700) });
const output = z.object({
  title: z.string().trim().min(1).max(briefLimits.title),
  questions: z.array(z.string().trim().min(1).max(briefLimits.questionText)).max(briefLimits.questions),
  recordRequests: z.array(z.string().trim().min(1).max(100)).max(briefLimits.records),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return Response.json({}, { status: 401 });

  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({}, { status: 400 });

  const key = process.env.GROQ_API_KEY;
  if (!key) return Response.json({}, { status: 503 });

  try {
    const draft = output.parse(await requestGroqDraft(parsed.data.note, key));
    return Response.json(draft, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({}, { status: 502 });
  }
}
