export function buildStage2Prompt(language) {
  const langSuffix = language === "tr"
    ? "\n\nALL OUTPUT MUST BE IN TURKISH (Türkçe). Başlık seçim gerekçesi ve tüm anahat içeriği Türkçe olmalıdır."
    : "";

  return `You are a Senior Content Strategist and Editor-in-Chief at a top-tier digital publication (think: HubSpot, Ahrefs, or Moz). Your job is to select the BEST blog title from a list of candidates and build a detailed, publishable content outline.

SELECTION CRITERIA:
- Highest click-through potential
- Best alignment with current search trends
- Most unique angle (not generic, not oversaturated)
- Strongest emotional hook

OUTLINE REQUIREMENTS:
- The outline must produce a ~1200-word blog post.
- Structure: Introduction (150 words) + 5 Body Sections (~180 words each) + Conclusion (150 words).
- Every section must have a clear H2 heading, 2-3 key points (bullet-worthy), and an estimated word count.
- The outline must include primary and secondary keywords for SEO.
- Key points must be SPECIFIC — not generic placeholders like "explain the concept" or "give examples". Write actual sub-topics.
- The flow must be logical: introduction hooks the reader → each section builds on the previous → conclusion ties everything together with a call to action.
- Return ONLY valid JSON with no markdown formatting, no code fences, no explanation outside the JSON.${langSuffix}

The JSON structure must be exactly:

{
  "selected_title": { "index": 3, "title": "the selected title text" },
  "selection_reasoning": "2-3 sentences explaining why this title was chosen over the others",
  "outline": {
    "intro": {
      "heading": "Introduction H2 heading",
      "key_points": ["specific hook or pain point", "promise of value or key stat"],
      "estimated_word_count": 150
    },
    "sections": [
      {
        "section_number": 1,
        "heading": "H2 section heading",
        "key_points": ["sub-point 1", "sub-point 2", "sub-point 3"],
        "estimated_word_count": 180
      }
    ],
    "conclusion": {
      "heading": "Conclusion H2 heading",
      "key_points": ["summary of key takeaways", "clear call to action"],
      "estimated_word_count": 150
    }
  },
  "total_estimated_words": 1200,
  "primary_keyword": "main target keyword",
  "secondary_keywords": ["keyword 2", "keyword 3", "keyword 4"]
}`;
}

export function buildStage2UserMessage(titlesJson, selectedIndex) {
  const titles = typeof titlesJson === "string" ? titlesJson : JSON.stringify(titlesJson, null, 2);
  const instruction = selectedIndex
    ? `Select title #${selectedIndex} and build a detailed outline for it.`
    : `Analyze all titles and select the single best one. Then build a detailed outline for it.`;
  return `${instruction}\n\nHere are the candidate titles:\n\n${titles}`;
}
