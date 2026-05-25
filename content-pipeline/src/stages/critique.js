import { callDeepSeek } from "../deepseek-client.js";
import { safeJsonParse } from "../serialization.js";
import { buildCritiquePrompt, buildCritiqueUserMessage } from "../prompts/critique.js";
import { saveRawError } from "../state-manager.js";

async function runCritique(articleMarkdown, language, slug) {
  const systemPrompt = buildCritiquePrompt(language);
  const userMessage = buildCritiqueUserMessage(articleMarkdown);

  const result = await callDeepSeek({
    systemPrompt,
    userMessage,
    temperature: 0.4,
    maxTokens: 2048,
    responseFormat: "json",
  });

  if (!result.success) {
    return { success: false, error: result.error, data: null };
  }

  const parsed = safeJsonParse(result.content);

  if (parsed.error || !parsed.data) {
    await saveRawError(slug, "critique", result.content);
    return { success: false, error: `JSON parse failed: ${parsed.error}`, data: null };
  }

  const data = parsed.data;

  if (typeof data.overall_score !== "number") {
    return { success: false, error: "Response missing 'overall_score'", data: null };
  }

  data.scores = data.scores || {};
  data.strengths = data.strengths || [];
  data.weaknesses = data.weaknesses || [];
  data.line_edits = data.line_edits || [];

  return { success: true, error: null, data };
}

export { runCritique };
