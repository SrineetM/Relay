import { z } from "zod";

const localBriefModel = "Qwen2.5-0.5B-Instruct-q4f32_1-MLC";

const copySchema = z.object({
  title: z.string().trim().min(1).max(80),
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

export async function suggestBriefTitle(engine: LocalEngine, note: string) {
  const result = await engine.chat.completions.create({
    messages: [
      { role: "system", content: "Return JSON with a short neutral appointment title based on the patient's note. Use at most six words. Do not add names, symptoms, diagnoses, or advice." },
      { role: "user", content: note },
    ],
    response_format: {
      type: "json_object",
      schema: JSON.stringify({
        type: "object",
        properties: { title: { type: "string" } },
        required: ["title"],
        additionalProperties: false,
      }),
    },
    temperature: 0,
    max_tokens: 48,
  });
  return copySchema.parse(JSON.parse(result.choices[0]?.message.content ?? "")).title;
}
