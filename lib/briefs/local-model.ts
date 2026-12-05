import { z } from "zod";

const localBriefModel = "Qwen2.5-0.5B-Instruct-q4f32_1-MLC";

const copySchema = z.object({
  title: z.string().trim().min(1).max(80),
  question: z.string().trim().max(139),
});

type LocalEngine = Awaited<ReturnType<typeof import("@mlc-ai/web-llm").CreateWebWorkerMLCEngine>>;

export async function loadBriefModel(progress: (label: string) => void) {
  const { CreateWebWorkerMLCEngine } = await import("@mlc-ai/web-llm");
  const worker = new Worker(new URL("./local-model.worker.ts", import.meta.url), { type: "module" });
  try {
    const engine = await CreateWebWorkerMLCEngine(worker, localBriefModel, {
      initProgressCallback: (event) => progress(event.text),
    });
    return { engine, release: () => worker.terminate() };
  } catch (error) {
    worker.terminate();
    throw error;
  }
}

export async function polishBriefNote(engine: LocalEngine, note: string) {
  const result = await engine.chat.completions.create({
    messages: [
      { role: "system", content: "Return JSON with a short visit title and the first question the patient wants to ask. Use an empty string if they have no question. Preserve their intent and add no facts or advice." },
      { role: "user", content: note },
    ],
    response_format: {
      type: "json_object",
      schema: JSON.stringify({
        type: "object",
        properties: { title: { type: "string" }, question: { type: "string" } },
        required: ["title", "question"],
        additionalProperties: false,
      }),
    },
    temperature: 0,
    max_tokens: 100,
  });
  const { title, question } = copySchema.parse(JSON.parse(result.choices[0]?.message.content ?? ""));
  return { title, question: question && (question.endsWith("?") ? question : question.replace(/[.!]$/, "") + "?") };
}
