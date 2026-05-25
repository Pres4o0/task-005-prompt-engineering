import OpenAI from "openai";
import {
  API_KEY,
  BASE_URL,
  MODEL,
  MAX_RETRIES,
  RETRY_DELAYS_MS,
} from "./config.js";

let client = null;

function getClient() {
  if (!API_KEY) {
    throw new Error(
      "DEEPSEEK_API_KEY is not set. Create a .env file with DEEPSEEK_API_KEY=sk-your-key"
    );
  }
  if (!client) {
    client = new OpenAI({ apiKey: API_KEY, baseURL: BASE_URL });
  }
  return client;
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callDeepSeek({
  systemPrompt,
  userMessage,
  temperature = 0.7,
  maxTokens = 4096,
  responseFormat = "text",
}) {
  const openai = getClient();

  const params = {
    model: MODEL,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userMessage },
    ],
    temperature,
    max_tokens: maxTokens,
  };

  if (responseFormat === "json") {
    params.response_format = { type: "json_object" };
  }

  let lastError = null;

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      const response = await openai.chat.completions.create(params);
      const content = response.choices[0]?.message?.content || "";
      const finishReason = response.choices[0]?.finish_reason || "";

      return { content, finishReason, success: true, error: null };
    } catch (err) {
      lastError = err;
      const status = err.status || err.code;
      const retryable =
        status === 429 ||
        status === 500 ||
        status === 502 ||
        status === 503 ||
        status === 504 ||
        err.code === "ECONNRESET" ||
        err.code === "ETIMEDOUT" ||
        err.code === "ENOTFOUND";

      if (!retryable || attempt === MAX_RETRIES - 1) {
        break;
      }

      const waitMs = RETRY_DELAYS_MS[attempt] + Math.random() * 1000;
      console.warn(
        `API error (attempt ${attempt + 1}/${MAX_RETRIES}): ${err.message}. Retrying in ${Math.round(waitMs / 1000)}s...`
      );
      await delay(waitMs);
    }
  }

  return {
    content: "",
    finishReason: "",
    success: false,
    error: lastError?.message || "Unknown API error",
  };
}

export { callDeepSeek };
