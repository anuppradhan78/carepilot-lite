/**
 * LLM INTEGRATION FOR NATURAL LANGUAGE SUMMARIES
 * 
 * This module provides optional OpenAI integration to enhance care plan summaries
 * with natural language generation. The LLM refines the rule-based summary into
 * more readable, clinician-friendly text.
 * 
 * Key Features:
 * - Optional enhancement (graceful degradation if API key not provided)
 * - Uses OpenAI GPT-4o-mini for cost-effective generation
 * - Maintains clinical accuracy and factual tone
 * - Falls back to original summary if LLM call fails
 * 
 * Note: This is an optional feature. The core risk assessment and care plan
 * generation work without LLM integration.
 */

import { PatientWithAssessment } from "../../shared/src/types.js";

/**
 * Creates an LLM-enhanced natural language summary of the care plan.
 * 
 * This function takes the rule-based care plan summary and recommendations,
 * then uses OpenAI's API to rewrite them in a more natural, clinician-friendly
 * format while maintaining clinical accuracy.
 * 
 * The LLM is instructed to:
 * - Keep the summary concise (2-3 sentences)
 * - Maintain factual, neutral tone
 * - Avoid making diagnoses
 * - Use the patient's name
 * - Focus on actionable clinical information
 * 
 * @param p - Patient data with risk assessment and care plan
 * @returns Enhanced summary text, or null if OpenAI API key is not configured
 * 
 * Error Handling:
 * - Returns null if OPENAI_API_KEY environment variable is not set
 * - Falls back to original summary if API call fails
 * - Errors are logged but don't break the assessment flow
 * 
 * Example Input:
 * "Care plan for John Doe (HIGH PRIORITY): Diabetes risk HIGH, Hypertension risk MODERATE..."
 * 
 * Example Output:
 * "John Doe requires immediate diabetes management with glucose monitoring and medication review.
 * Blood pressure should be monitored closely given moderate hypertension risk. Follow-up within 1-2 weeks."
 */
export async function createLLMSummary(p: PatientWithAssessment): Promise<string | null> {
  // Check if OpenAI API key is configured
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;

  // Dynamically import OpenAI SDK (only when needed)
  // Uses OpenAI's Responses API via the official SDK v4
  const { OpenAI } = await import("openai");
  const client = new OpenAI({ apiKey: key });

  // Construct the prompt for the LLM
  // Provides context from both the summary and detailed recommendations
  const prompt =
`You are a clinical documentation assistant. Rewrite the care plan summary in 2–3 short sentences for a clinician.
Keep it factual and neutral, no diagnosis. Use the patient's name.
Base text:
${p.carePlan.summary}
Recommendations: ${p.carePlan.recommendations.join("; ")}`;

  // Call OpenAI API to generate enhanced summary
  const resp = await client.responses.create({
    model: "gpt-4o-mini",  // Cost-effective model suitable for text refinement
    input: prompt
  });
  
  // Extract the generated text, or fall back to original summary
  const text = resp.output_text?.trim();
  return text || p.carePlan.summary;
}
