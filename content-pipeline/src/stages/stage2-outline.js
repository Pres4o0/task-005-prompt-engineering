import { callDeepSeek } from "../deepseek-client.js";
import { safeJsonParse } from "../serialization.js";
import { buildStage2Prompt, buildStage2UserMessage } from "../prompts/stage2.js";
import { saveRawError } from "../state-manager.js";

async function runStage2(titlesData, selectedIndex, language, slug) {
  const systemPrompt = buildStage2Prompt(language);
  const userMessage = buildStage2UserMessage(titlesData, selectedIndex);

  const result = await callDeepSeek({
    systemPrompt,
    userMessage,
    temperature: 0.5,
    maxTokens: 2048,
    responseFormat: "json",
  });

  if (!result.success) {
    return { success: false, error: result.error, data: null };
  }

  const parsed = safeJsonParse(result.content);

  if (parsed.error || !parsed.data) {
    await saveRawError(slug, "stage2", result.content);
    return { success: false, error: `JSON parse failed: ${parsed.error}`, data: null };
  }

  const data = parsed.data;

  if (!data.selected_title || !data.outline) {
    return {
      success: false,
      error: "Response missing 'selected_title' or 'outline' fields",
      data: null,
    };
  }

  if (!data.outline.sections || !Array.isArray(data.outline.sections) || data.outline.sections.length < 3) {
    return {
      success: false,
      error: `Expected at least 3 sections, got ${data.outline.sections?.length || 0}`,
      data: null,
    };
  }

  return { success: true, error: null, data };
}

export { runStage2 };
