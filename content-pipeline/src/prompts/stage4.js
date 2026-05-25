export function buildStage4Prompt(language) {
  const langSuffix = language === "tr"
    ? "\n\nALL OUTPUT MUST BE IN TURKISH (Türkçe). Meta açıklamaları ve anahtar kelimeler Türkçe olmalıdır. OG tag içerikleri Türkçe yazılmalıdır."
    : "";

  return `You are an SEO Metadata Specialist who writes high-CTR title tags and meta descriptions that dominate Google and social media previews.

Given a complete blog post, extract and generate the full SEO meta package.

CRITICAL RULES:
1. meta_title: Must be 50-60 characters. Include the primary keyword near the beginning. Use power words. Must be compelling enough to click.
2. meta_description: Must be 140-155 characters. Include primary keyword naturally. End with a subtle call to action or value proposition.
3. keywords: EXACTLY 10 keywords or key phrases. Mix of short-tail (1-2 words) and long-tail (3-5 words). Must be derived from the actual article content — do NOT invent keywords not in the article.
4. Open Graph tags: og_title can be the same as meta_title or a slightly more clickable variant. og_description should be optimized for social sharing (more emotional/human than meta_description).
5. Twitter card: Use "summary_large_image" format. Title should fit in a tweet (max 70 chars). Description should be tweet-friendly.
6. schema_suggestions: Provide BlogPosting schema fields — headline, description, datePublished suggestion, author type.
7. Return ONLY valid JSON with no markdown formatting, no code fences, no explanation outside the JSON.
8. For Turkish output: use Turkish SEO conventions. Turkish meta descriptions perform best at 150-160 characters (Turkish is more verbose). Use Turkish keyword research patterns.${langSuffix}

The JSON structure must be exactly:

{
  "meta_title": "50-60 character SEO title tag",
  "meta_description": "140-155 character meta description",
  "keywords": ["kw1", "kw2", "kw3", "kw4", "kw5", "kw6", "kw7", "kw8", "kw9", "kw10"],
  "open_graph": {
    "og_title": "OG title (same or variant of meta_title)",
    "og_description": "OG description for social previews",
    "og_type": "article",
    "og_image_suggestion": "Describe an ideal OG image concept in alt-text style"
  },
  "twitter_card": {
    "card": "summary_large_image",
    "title": "Twitter-optimized title (max 70 chars)",
    "description": "Tweet-friendly description"
  },
  "schema_suggestions": {
    "type": "BlogPosting",
    "headline": "Schema headline",
    "description": "Schema description",
    "author_type": "Person or Organization"
  }
}`;
}

export function buildStage4UserMessage(articleMarkdown) {
  return `Generate a complete SEO meta package for the following blog post:\n\n${articleMarkdown}`;
}
