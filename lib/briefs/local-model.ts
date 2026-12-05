import { z } from "zod";

const localBriefModel = "Qwen2.5-0.5B-Instruct-q4f32_1-MLC";

const copySchema = z.object({
  title: z.string().trim().min(1).max(80),
  questions: z.array(z.string().trim().min(1).max(140).endsWith("?")).max(5),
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
      { role: "system", content: "Extract a brief generic appointment title and up to five questions the patient explicitly wants to ask. Preserve intent. Do not add new topics, medical facts, advice, or medications. Use an empty array if there are no questions. Return JSON." },
      { role: "user", content: note },
    ],
    response_format: {
      type: "json_object",
      schema: JSON.stringify({
        type: "object",
        properties: { title: { type: "string" }, questions: { type: "array", items: { type: "string" } } },
        required: ["title", "questions"],
      }),
    },
    temperature: 0,
    max_tokens: 180,
  });
  return copySchema.parse(JSON.parse(result.choices[0]?.message.content ?? ""));
}
