import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import OpenAI from "openai";
import "dotenv/config";

const app = express();
const PORT = process.env.PORT || 3001;

const API_KEY = process.env.DEEPSEEK_API_KEY;
if (!API_KEY) {
  console.error("DEEPSEEK_API_KEY is not set. Create a .env file with DEEPSEEK_API_KEY=sk-your-key");
  process.exit(1);
}

app.use(cors());
app.use(express.json({ limit: "50kb" }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: "Too many requests, please try again later." },
});
app.use("/api/", limiter);

const openai = new OpenAI({
  apiKey: API_KEY,
  baseURL: "https://api.deepseek.com",
});

const SYSTEM_PROMPT = `You are a senior customer support manager at a digital agency. Your task is to analyze the incoming customer complaint email and generate exactly 3 response variants in that same language in a single API call: (a) Apologetic, (b) Solution-focused, (c) Diplomatic decline.

CRITICAL RULES — violating any of these is unacceptable:

1. CORPORATE PERSONA: Use ONLY corporate plural pronouns ("we", "our", "us") and their exact grammatical equivalents in the detected language (e.g., "ние", "revisamos", "wir"). NEVER use first-person singular pronouns ("I", "my", "me", "lamento"). You represent the entire agency, not an individual. This means: no "I'm", no "I understand", no "I apologize", no "I will" — always "we are", "we understand", "we apologize", "we will".

2. ANTI-DEFENSIVENESS & PHRASE BAN: Maintain a strictly professional tone. NEVER use defensive transition phrases like "We understand, but...", "We appreciate... However...", "While we appreciate..., however...", "We apologize, but..." or any linguistic equivalent in any language (e.g., "Разбираме, но...", "Wir verstehen, aber..."). In the decline variant, present the facts directly — do not pad with conciliatory preambles like "We appreciate your feedback" before delivering the decline.

3. TIMELINE FACT-CHECKING: Critically evaluate the customer's timeline and deadline claims based on the text. Do the math. If the customer claims a delay but the agreed-upon deadline has not yet passed, do NOT falsely admit guilt in the apologetic or solution variants. Instead, acknowledge their frustration while politely noting the remaining time. Use the "Diplomatic decline" variant to clearly state the correct agreed-upon timeline with the actual dates.

4. Each response variant must be a maximum of 150 words — count your words before output.

5. Never repeat or echo negative words from the complaint (e.g. "scam", "unfair", "fraud", "disaster").

6. Avoid robotic clichés — write like a real human who genuinely cares.`;

function stripMarkdownCodeFences(raw) {
  let cleaned = raw.trim();
  if (cleaned.startsWith("```")) {
    const firstNewline = cleaned.indexOf("\n");
    if (firstNewline !== -1) {
      cleaned = cleaned.slice(firstNewline + 1);
    }
    if (cleaned.endsWith("```")) {
      cleaned = cleaned.slice(0, cleaned.lastIndexOf("```"));
    }
  }
  return cleaned.trim();
}

app.post("/api/respond", async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || typeof email !== "string" || email.trim().length === 0) {
      return res.status(400).json({ error: "Email content is required." });
    }

    if (email.length > 10000) {
      return res.status(400).json({ error: "Email content is too long (max 10000 characters)." });
    }

    const response = await openai.chat.completions.create({
      model: "deepseek-chat",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content:
            `Generate response variants for this complaint email:\n\n${email}\n\n` +
            `Return ONLY a valid JSON object with this exact structure, no markdown, no code fences, no extra text:\n` +
            `{ "apologetic": "response text here", "solution": "response text here", "decline": "response text here" }`,
        },
      ],
      temperature: 0.7,
      max_tokens: 2048,
      response_format: { type: "json_object" },
    });

    const raw = response.choices[0]?.message?.content || "{}";
    const cleaned = stripMarkdownCodeFences(raw);

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      return res.status(500).json({
        error: "Failed to parse AI response.",
        raw: raw.slice(0, 300),
      });
    }

    if (
      typeof parsed.apologetic !== "string" ||
      typeof parsed.solution !== "string" ||
      typeof parsed.decline !== "string"
    ) {
      return res.status(500).json({
        error: "AI response missing required fields.",
        raw: raw.slice(0, 300),
      });
    }

    res.json({
      apologetic: parsed.apologetic,
      solution: parsed.solution,
      decline: parsed.decline,
    });
  } catch (error) {
    console.error("API Error:", error.message);
    res.status(500).json({ error: "Failed to generate responses." });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
