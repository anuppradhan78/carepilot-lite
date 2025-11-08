import { PatientWithAssessment } from "../../shared/src/types.js";

export async function createLLMSummary(p: PatientWithAssessment): Promise<string | null> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;

  // Minimal LLM call to refine summary (optional)
  // Uses OpenAI's Responses API via the official SDK v4
  const { OpenAI } = await import("openai");
  const client = new OpenAI({ apiKey: key });

  const prompt =
`You are a clinical documentation assistant. Rewrite the care plan summary in 2–3 short sentences for a clinician.
Keep it factual and neutral, no diagnosis. Use the patient's name.
Base text:
${p.carePlan.summary}
Recommendations: ${p.carePlan.recommendations.join("; ")}`;

  const resp = await client.responses.create({
    model: "gpt-4o-mini",
    input: prompt
  });
  const text = resp.output_text?.trim();
  return text || p.carePlan.summary;
}
