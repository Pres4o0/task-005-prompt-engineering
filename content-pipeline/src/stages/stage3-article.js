import { callDeepSeek } from "../deepseek-client.js";
import { countWords, endsWithSentenceEnd } from "../serialization.js";
import {
  buildStage3Prompt,
  buildStage3UserMessage,
  buildStage3ContinuationPrompt,
} from "../prompts/stage3.js";
import { MAX_TOKENS_ARTICLE } from "../config.js";

const MIN_WORDS = 1100;
const MAX_CONTINUATION_RETRIES = 2;

async function runStage3(outlineData, language, slug) {
  const systemPrompt = buildStage3Prompt(language);
  const userMessage = buildStage3UserMessage(outlineData);

  const result = await callDeepSeek({
    systemPrompt,
    userMessage,
    temperature: 0.7,
    maxTokens: MAX_TOKENS_ARTICLE,
    responseFormat: "text",
  });

  if (!result.success) {
    return { success: false, error: result.error, data: null, wordCount: 0 };
  }

  let article = result.content;
  let finishReason = result.finishReason;
  let wasTruncated = finishReason === "length" || !endsWithSentenceEnd(article);

  for (let i = 0; i < MAX_CONTINUATION_RETRIES; i++) {
    const wc = countWords(article);

    if (wc >= MIN_WORDS && !wasTruncated) {
      return { success: true, error: null, data: article, wordCount: wc };
    }

    if (wc >= MIN_WORDS && wasTruncated && endsWithSentenceEnd(article)) {
      return { success: true, error: null, data: article, wordCount: wc, warning: "Slightly short but complete" };
    }

    console.warn(
      `  Article is ${wc} words (target: 1200). Requesting continuation (attempt ${i + 1}/${MAX_CONTINUATION_RETRIES})...`
    );

    const contResult = await callDeepSeek({
      systemPrompt: "",
      userMessage: buildStage3ContinuationPrompt(article),
      temperature: 0.7,
      maxTokens: MAX_TOKENS_ARTICLE,
      responseFormat: "text",
    });

    if (!contResult.success) {
      return {
        success: true,
        error: null,
        data: article,
        wordCount: wc,
        warning: `Continuation failed: ${contResult.error}. Article saved at ${wc} words.`,
      };
    }

    article += "\n\n" + contResult.content;
    finishReason = contResult.finishReason;
    wasTruncated = finishReason === "length" || !endsWithSentenceEnd(article);
  }

  const finalWc = countWords(article);
  if (finalWc < MIN_WORDS) {
    return {
      success: true,
      error: null,
      data: article,
      wordCount: finalWc,
      warning: `Article is ${finalWc} words after ${MAX_CONTINUATION_RETRIES} continuations (target: 1200).`,
    };
  }

  return { success: true, error: null, data: article, wordCount: finalWc };
}

export { runStage3 };
