import { callDeepSeek } from "../deepseek-client.js";
import { safeJsonParse } from "../serialization.js";
import { buildStage4Prompt, buildStage4UserMessage } from "../prompts/stage4.js";
import { saveRawError } from "../state-manager.js";

async function runStage4(articleMarkdown, language, slug) {
  const systemPrompt = buildStage4Prompt(language);
  const userMessage = buildStage4UserMessage(articleMarkdown);

  const result = await callDeepSeek({
    systemPrompt,
    userMessage,
    temperature: 0.3,
    maxTokens: 1024,
    responseFormat: "json",
  });

  if (!result.success) {
    return { success: false, error: result.error, data: null };
  }

  const parsed = safeJsonParse(result.content);

  if (parsed.error || !parsed.data) {
    await saveRawError(slug, "stage4", result.content);
    return { success: false, error: `JSON parse failed: ${parsed.error}`, data: null };
  }

  const data = parsed.data;

  if (!data.meta_title || !data.meta_description) {
    return {
      success: false,
      error: "Response missing 'meta_title' or 'meta_description' fields",
      data: null,
    };
  }

  if (!data.keywords || !Array.isArray(data.keywords)) {
    data.keywords = [];
  }

  return { success: true, error: null, data };
}

export { runStage4 };
