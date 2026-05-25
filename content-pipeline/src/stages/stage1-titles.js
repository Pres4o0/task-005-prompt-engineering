import { callDeepSeek } from "../deepseek-client.js";
import { safeJsonParse } from "../serialization.js";
import { buildStage1Prompt, buildStage1UserMessage } from "../prompts/stage1.js";
import { saveRawError } from "../state-manager.js";

async function runStage1(topic, language, slug) {
  const systemPrompt = buildStage1Prompt(language);
  const userMessage = buildStage1UserMessage(topic);

  const result = await callDeepSeek({
    systemPrompt,
    userMessage,
    temperature: 0.8,
    maxTokens: 2048,
    responseFormat: "json",
  });

  if (!result.success) {
    return { success: false, error: result.error, data: null };
  }

  const parsed = safeJsonParse(result.content);

  if (parsed.error || !parsed.data) {
    await saveRawError(slug, "stage1", result.content);
    return { success: false, error: `JSON parse failed: ${parsed.error}`, data: null };
  }

  const data = parsed.data;

  if (!data.titles || !Array.isArray(data.titles) || data.titles.length < 5) {
    return {
      success: false,
      error: `Expected at least 5 titles, got ${data.titles?.length || 0}`,
      data: null,
    };
  }

  for (const t of data.titles) {
    if (!t.title || !t.hook) {
      return { success: false, error: "Title objects must have 'title' and 'hook' fields", data: null };
    }
  }

  return { success: true, error: null, data };
}

export { runStage1 };
