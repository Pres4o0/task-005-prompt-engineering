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

function safeJsonParse(raw) {
  let cleaned = stripMarkdownCodeFences(raw);

  try {
    return { data: JSON.parse(cleaned), error: null };
  } catch {}

  const jsonMatch = cleaned.match(/\{(?:[^{}]|(?:\{[^{}]*\}))*\}/s);
  if (jsonMatch) {
    try {
      return { data: JSON.parse(jsonMatch[0]), error: null };
    } catch {}
  }

  const arrayMatch = cleaned.match(/\[(?:[^\[\]]|(?:\[[^\[\]]*\]))*\]/s);
  if (arrayMatch) {
    try {
      return { data: JSON.parse(arrayMatch[0]), error: null };
    } catch {}
  }

  return { data: null, error: "Failed to parse JSON from response" };
}

function countWords(text) {
  return text.trim().split(/\s+/).length;
}

function endsWithSentenceEnd(text) {
  const trimmed = text.trimEnd();
  const lastChar = trimmed.charAt(trimmed.length - 1);
  return [".", "!", "?", '"', "\u201D", "\u201C"].includes(lastChar);
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export { stripMarkdownCodeFences, safeJsonParse, countWords, endsWithSentenceEnd, slugify };
