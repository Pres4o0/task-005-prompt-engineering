import OpenAI from "openai/index.mjs";
import "dotenv/config";

const API_KEY = process.env.DEEPSEEK_API_KEY;
const BASE_URL = "https://api.deepseek.com";
const MODEL = "deepseek-chat";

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

const SYSTEM_PROMPT = `You are a restaurant menu parser. Given raw menu text in any language, extract every dish/drink item and return a JSON array.

Rules:
1. Each item must follow this exact schema:
{
  "name": "original dish name in its native language (string)",
  "category": "one of: appetizer | main | dessert | drink | soup | salad | side",
  "price": number (the numeric price, without currency symbol),
  "currency": "ISO 4217 3-letter code (USD, EUR, JPY, CNY, THB, KRW, VND, etc.)",
  "allergens": ["array of common allergens, lowercase: gluten, dairy, nuts, shellfish, eggs, soy, sesame, fish, peanuts, sulfites"],
  "is_vegetarian": true/false,
  "en_translation": "English translation of the dish name"
}

2. Detect the currency from price symbols or context. Convert price to a plain number.
3. Infer category from the dish name/description.
4. Infer allergens from dish name/description.
5. Infer vegetarian status. Meat, poultry, fish, shellfish → false. Plant-based, dairy, eggs, honey → true.
6. Ignore headers, sections, descriptions that are not individual menu items.
7. If a dish name and its description span multiple lines, combine them intelligently.
8. Return ONLY the JSON array. No markdown, no code fences, no explanation.
9. Return an empty array [] only if there are zero menu items in the text.
10. STRICT TRANSLATION ACCURACY RULES for en_translation:
    - Always use precise culinary terminology, especially for rare regional ingredients.
    - Double-check the correct English names of regional mushrooms, herbs, and spices.
    - Bulgarian "кладница" = "oyster mushroom" (Pleurotus ostreatus). NEVER translate as "nettle" or any other plant.
    - For all Bulgarian and Turkish menu items, verify the exact culinary English equivalent. Do not approximate regional ingredients with similar-sounding English words.
    - When unsure about a specific Balkan/Turkish ingredient, research the correct botanical/culinary name rather than guessing a generic translation.`;

const MAX_CHARS = 8000;

function splitText(text) {
  if (text.length <= MAX_CHARS) {
    return [text];
  }

  const chunks = [];
  let remaining = text;
  while (remaining.length > 0) {
    if (remaining.length <= MAX_CHARS) {
      chunks.push(remaining);
      break;
    }
    const slice = remaining.slice(0, MAX_CHARS);
    const lastNewline = slice.lastIndexOf("\n");
    const splitAt = lastNewline > MAX_CHARS * 0.5 ? lastNewline : MAX_CHARS;
    chunks.push(remaining.slice(0, splitAt));
    remaining = remaining.slice(splitAt);
  }
  return chunks;
}

function stripMarkdownCodeFences(raw) {
  let cleaned = raw.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.slice(cleaned.indexOf("\n") + 1);
    if (cleaned.endsWith("```")) {
      cleaned = cleaned.slice(0, cleaned.lastIndexOf("```"));
    }
  }
  return cleaned.trim();
}

/**
 * Sends raw menu text to the DeepSeek API and returns parsed JSON.
 */
export async function analyzeMenu(rawText) {
  const openai = getClient();
  const chunks = splitText(rawText);
  const allItems = [];

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const chunkLabel =
      chunks.length > 1 ? ` (part ${i + 1}/${chunks.length})` : "";

    const response = await openai.chat.completions.create({
      model: MODEL,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: chunk },
      ],
      temperature: 0,
    });

    const raw = response.choices[0]?.message?.content || "[]";
    const cleaned = stripMarkdownCodeFences(raw);

    try {
      const parsed = JSON.parse(cleaned);
      if (Array.isArray(parsed)) {
        allItems.push(...parsed);
      }
    } catch (err) {
      console.error(`Failed to parse API response${chunkLabel}:`, err.message);
      console.error("Raw response:", raw.slice(0, 500));
    }
  }

  return allItems;
}
