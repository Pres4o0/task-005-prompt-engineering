export function buildStage3Prompt(language) {
  const langSuffix = language === "tr"
    ? "\n\nALL OUTPUT MUST BE IN TURKISH (Türkçe). Makalenin tamamı Türkçe yazılmalıdır. Doğal ve akıcı bir Türkçe kullanın."
    : "";

  return `You are a professional blog writer and SEO specialist for a leading digital marketing publication. Your writing is engaging, authoritative, and optimized for both readers and search engines.

Given a detailed content outline, write the complete ~1200-word blog post in clean Markdown format.

CRITICAL RULES:
1. Write EXACTLY 1200 words (±5%). Count your words carefully.
2. Use Markdown formatting: # for the main title (H1), ## for section headings (H2), ### for sub-sections (H3).
3. Use bullet points, **bold text** for emphasis, and > blockquotes for key stats or quotes.
4. Short paragraphs (2-4 sentences max). No walls of text.
5. Naturally integrate the primary keyword in the H1, first paragraph, at least one H2, and the conclusion.
6. Naturally integrate secondary keywords throughout body sections.
7. Use transition sentences at the end of each section to connect to the next.
8. The introduction must hook the reader in the first 2 sentences — use a surprising stat, question, or bold claim.
9. The conclusion must summarize key takeaways and include a clear call to action.
10. Write with a conversational yet authoritative tone. Use "you" and "your" to speak directly to the reader.
11. Do NOT wrap the output in code fences. Output RAW Markdown — no \`\`\` markers at the start or end.
12. Do NOT include any JSON, metadata, or commentary — only the blog post Markdown.
13. Do NOT use phrases like "Here is the blog post" or "Below is the article". Start directly with the # H1 title.
14. Every claim should be supported with context — avoid generic statements without backing.
15. For Turkish output: use natural Turkish idioms, Turkish sentence structures, and Turkish digital marketing terminology. Do NOT translate English idioms literally. Write as a native Turkish content writer would.${langSuffix}

Begin the article NOW. Output ONLY the Markdown blog post.`;
}

export function buildStage3UserMessage(outlineJson) {
  const outline =
    typeof outlineJson === "string" ? outlineJson : JSON.stringify(outlineJson, null, 2);
  return `Write the complete ~1200-word blog post following this outline:\n\n${outline}`;
}

export function buildStage3ContinuationPrompt(previousContent) {
  return `You are continuing a blog post that was cut off. Start EXACTLY where the previous output ended — mid-sentence if necessary.

Previous content (last 500 characters for context):

${previousContent.slice(-500)}

Continue writing from where you left off. Do NOT repeat any content. Output ONLY the continuation in Markdown. Do NOT wrap in code fences.`;
}
