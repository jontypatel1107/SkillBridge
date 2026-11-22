import { env } from "../config/env";

const PRIMARY_MODEL = "gemini-2.5-flash";
const FALLBACK_MODEL = "gemini-flash-latest";

interface GeminiOptions {
  responseMimeType?: string;
}

async function callGeminiApi(model: string, prompt: string, options?: GeminiOptions): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.gemini.apiKey}`;

  const body: Record<string, unknown> = {
    contents: [{ parts: [{ text: prompt }] }],
  };

  if (options?.responseMimeType) {
    body.generationConfig = { responseMimeType: options.responseMimeType };
  }

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API error (${response.status}) on ${model}: ${errText}`);
  }

  const data = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };

  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error(`Gemini returned an empty response on ${model}`);
  }

  return text;
}

export async function generateWithGemini(prompt: string, options?: GeminiOptions): Promise<string> {
  if (!env.gemini.apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not set. Add it to your .env to enable AI features."
    );
  }

  try {
    return await callGeminiApi(PRIMARY_MODEL, prompt, options);
  } catch (primaryErr) {
    console.warn(
      `[Gemini] Primary model (${PRIMARY_MODEL}) error: ${(primaryErr as Error).message}. Attempting fallback (${FALLBACK_MODEL})...`
    );
    try {
      return await callGeminiApi(FALLBACK_MODEL, prompt, options);
    } catch (fallbackErr) {
      throw new Error(`AI generation failed: ${(fallbackErr as Error).message}`);
    }
  }
}

export function cleanJsonResponse(raw: string): string {
  let cleaned = raw.trim();

  // Strip markdown code fences if present (e.g. ```json ... ```)
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  }

  // Extract JSON structure between outer braces or brackets if surrounding text exists
  const firstBrace = cleaned.indexOf("{");
  const firstBracket = cleaned.indexOf("[");
  let startIdx = -1;
  let endIdx = -1;

  if (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
    startIdx = firstBrace;
    endIdx = cleaned.lastIndexOf("}");
  } else if (firstBracket !== -1) {
    startIdx = firstBracket;
    endIdx = cleaned.lastIndexOf("]");
  }

  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    cleaned = cleaned.substring(startIdx, endIdx + 1);
  }

  return cleaned.trim();
}

// Asks Gemini to respond with ONLY JSON, then parses it — throws a clear
// error if the model didn't comply, so callers can decide how to handle it.
export async function generateJsonWithGemini<T>(prompt: string): Promise<T> {
  const strictPrompt = `${prompt}\n\nRespond with ONLY valid JSON. No markdown code fences, no preamble, no explanation — just the raw JSON object.`;
  const raw = await generateWithGemini(strictPrompt, { responseMimeType: "application/json" });
  const cleaned = cleanJsonResponse(raw);

  try {
    return JSON.parse(cleaned) as T;
  } catch (err) {
    console.error("[Gemini] Failed to parse JSON response. Raw output:", raw);
    throw new Error("Gemini did not return valid JSON");
  }
}

