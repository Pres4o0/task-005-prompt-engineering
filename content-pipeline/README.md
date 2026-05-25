# Multi-Stage Content Generation Pipeline

Generates SEO-optimized 1200-word blog posts from a single topic string using a 4-stage prompt chaining pipeline with the DeepSeek API. Features resumable pipeline execution, Turkish language support, and an optional editorial critique stage.

## Installation

```bash
git clone <repo-url>
cd content-pipeline
npm install
```

Create a `.env` file in the project root with your DeepSeek API key:

```
DEEPSEEK_API_KEY=sk-your-key-here
```

> **Security:** `.env` is gitignored. Never commit real API keys. Use `.env.example` as a template.

## Usage

```bash
node index.js "Your blog topic here" [options]
```

### Options

| Flag | Description |
|---|---|
| `--lang, -l <en\|tr>` | Output language (default: `en`). `tr` = Turkish for UnbelievableDigital blog |
| `--restart` | Ignore saved state, start from scratch |
| `--from <stage>` | Force start from: `stage1`, `stage2`, `stage3`, `stage4`, `critique` |
| `--critique, -c` | Enable editorial self-critique (Stage 5) |
| `--title <index>` | Pre-select title index (1-10), skips interactive prompt |
| `--help, -h` | Show usage |

### Examples

```bash
# Full pipeline — English
node index.js "How AI is transforming digital marketing in 2026"

# Turkish blog for UnbelievableDigital, with critique
node index.js "Yapay zeka dijital pazarlamay\u0131 nas\u0131l de\u011Fi\u015Ftiriyor" --lang tr --critique

# Resume from a specific stage (uses saved outputs)
node index.js "My blog topic" --from stage3

# Pre-select title #3, skip interactive mode
node index.js "My blog topic" --title 3 --restart
```

## Pipeline Stages

Each stage is a **separate API call** with its own system prompt. Every output is saved to disk, enabling resumption from any stage.

### Stage 1 — Title Generator

| Attribute | Value |
|---|---|
| **Role** | SEO Copywriter & Creative Strategist |
| **Input** | Raw topic string |
| **Output** | `outputs/{slug}/stage1_titles.json` |
| **Format** | JSON — 10 candidate titles, each with a unique hook, angle, and target keyword |

```json
{
  "topic": "How AI is transforming digital marketing",
  "titles": [
    {
      "index": 1,
      "title": "7 AI Marketing Strategies That Will Dominate 2026",
      "hook": "83% of marketers who adopted AI saw 2x ROI — here's how",
      "angle": "data-driven strategy",
      "target_keyword": "AI marketing strategies 2026",
      "click_through_potential": "very_high"
    }
  ]
}
```

### Stage 2 — Outline Builder

| Attribute | Value |
|---|---|
| **Role** | Senior Content Strategist & Editor-in-Chief |
| **Input** | Stage 1 JSON + selected title index |
| **Output** | `outputs/{slug}/stage2_outline.json` |
| **Format** | JSON — selected title with reasoning + detailed outline (intro, 5 sections, conclusion) |

```json
{
  "selected_title": { "index": 1, "title": "..." },
  "selection_reasoning": "This title combines urgency with a specific promise...",
  "outline": {
    "intro": { "heading": "...", "key_points": ["..."], "estimated_word_count": 150 },
    "sections": [
      { "section_number": 1, "heading": "...", "key_points": ["...", "..."], "estimated_word_count": 180 }
    ],
    "conclusion": { "heading": "...", "key_points": ["..."], "estimated_word_count": 150 }
  },
  "primary_keyword": "AI marketing strategies 2026",
  "secondary_keywords": ["AI content tools", "marketing automation 2026", "AI SEO"]
}
```

### Stage 3 — Article Writer

| Attribute | Value |
|---|---|
| **Role** | Professional Blog Writer & SEO Specialist |
| **Input** | Stage 2 outline JSON |
| **Output** | `outputs/{slug}/stage3_article.md` |
| **Format** | Raw Markdown — H1 title, H2 sections, H3 subsections, bullet points, bold text |

- Targets 1200 words (±5%)
- If output is truncated (<1100 words or mid-sentence cutoff), the pipeline automatically requests up to 2 continuations from the AI
- Max tokens per call: 4096

```markdown
# 7 AI Marketing Strategies That Will Dominate 2026

Artificial intelligence isn't just changing marketing — it's rewriting the rulebook...

## 1. Hyper-Personalization at Scale

The days of "Hi {first_name}" are over. AI now enables...

## 2. Predictive Customer Analytics

...
```

### Stage 4 — SEO Meta Packager

| Attribute | Value |
|---|---|
| **Role** | SEO Metadata Specialist |
| **Input** | Stage 3 Markdown article |
| **Output** | `outputs/{slug}/stage4_seo.json` |
| **Format** | JSON — meta title, description, 10 keywords, Open Graph, Twitter card, schema |

```json
{
  "meta_title": "7 AI Marketing Strategies That Will Dominate 2026",
  "meta_description": "Discover the 7 AI marketing strategies driving 2x ROI in 2026. From hyper-personalization to predictive analytics — get ahead of the curve.",
  "keywords": ["AI marketing", "marketing automation", "AI SEO", "predictive analytics", "hyper-personalization", "content generation AI", "digital marketing 2026", "AI tools", "marketing AI", "ROI optimization"],
  "open_graph": {
    "og_title": "7 AI Marketing Strategies for 2026",
    "og_description": "83% of marketers saw 2x ROI with these AI strategies. Here's the full playbook.",
    "og_type": "article",
    "og_image_suggestion": "Futuristic dashboard showing AI-powered marketing analytics with upward-trending graphs"
  },
  "twitter_card": {
    "card": "summary_large_image",
    "title": "7 AI Marketing Strategies for 2026",
    "description": "The complete playbook for AI-driven marketing success."
  },
  "schema_suggestions": {
    "type": "BlogPosting",
    "headline": "7 AI Marketing Strategies That Will Dominate 2026",
    "description": "Discover the 7 AI marketing strategies driving 2x ROI in 2026.",
    "author_type": "Person"
  }
}
```

### Critique Mode (Stage 5, optional)

| Attribute | Value |
|---|---|
| **Role** | Senior Editor & Content Quality Auditor |
| **Input** | Stage 3 Markdown article |
| **Output** | `outputs/{slug}/critique_report.json` |
| **Format** | JSON — scores (0-10) on 5 dimensions, strengths, weaknesses, line-level edits, rewritten paragraph |

```json
{
  "overall_score": 8.2,
  "scores": {
    "readability": 9,
    "seo_alignment": 8,
    "grammar_and_style": 9,
    "structure_and_flow": 7,
    "originality": 8
  },
  "strengths": [
    "Strong intro hook with specific stat",
    "Excellent use of transition sentences between sections"
  ],
  "weaknesses": [
    "Section 3 lacks supporting data — needs a case study or statistic",
    "Conclusion CTA is generic — should be specific to the reader's next step"
  ],
  "line_edits": [
    {
      "location": "Section 2, paragraph 1, sentence 3",
      "issue": "Run-on sentence with 3 independent clauses",
      "suggestion": "Break into: 'AI tools analyze customer data in real time. This enables marketers to adjust campaigns instantly.'"
    }
  ],
  "rewritten_paragraph": "Rather than guessing which subject line works best, AI tools now test thousands of variations simultaneously..."
}
```

## Prompt Iterations

### Stage 1 — Titles (v1 → Final)

**v1:** Simple title generation with basic SEO keywords. Output was generic — "10 Benefits of AI in Marketing", "How AI Helps Marketing" — lacking hooks and differentiation.

**Final:** Added 11 critical rules including:
- Each title must include a number, power word, or emotional trigger
- Each hook max 25 words, creates specific curiosity
- 10 distinct search intents (informational, commercial, comparison, listicle, how-to)
- Proven headline formulas enforced: "X Ways to...", "Why X is...", "X vs Y: Which..."
- Turkish mode: uses natural Turkish question patterns (Nasıl, Neden, Nedir)

### Stage 2 — Outline (v1 → Final)

**v1:** Basic section headings without detail. AI produced 3 vague sections with placeholders like "explain the concept" or "give examples."

**Final:** Added selection reasoning, strict word budget (150+5×180+150=1200), and requirement for SPECIFIC key points — no generic placeholders. Every section must flow logically with the previous one.

### Stage 3 — Article (v1 → Final)

**v1:** 800-900 words, generic paragraphs, inconsistent Markdown formatting. Often wrapped output in ` ```markdown ` code fences.

**Final:** Added 15 critical rules including:
- Exact word target with ±5% tolerance
- Natural keyword integration (H1, first paragraph, H2, conclusion)
- Short paragraphs (2-4 sentences max)
- No code fences — raw Markdown output
- Continuation mechanism: detects truncation (<1100 words or mid-sentence cutoff), requests up to 2 AI continuations, appends them to the article
- Turkish mode: natural Turkish idioms, NOT translated English idioms

### Stage 4 — SEO Meta (v1 → Final)

**v1:** Basic meta title/description only. Often exceeded character limits.

**Final:** Added character constraints (meta_title ≤60, meta_description ≤155), Open Graph tags with og:image concept, Twitter card in summary_large_image format, structured data (BlogPosting schema) suggestions. Turkish mode adjusts description length to 150-160 chars (Turkish is more verbose).

### Critique Mode (v1 → Final)

**v1:** Generic praise — "Great article, well structured" — useless feedback.

**Final:** 5-dimensional scoring (0-10), specific line-level edits with exact location and rewritten version, rewritten weakest paragraph demonstration, ban on vague praise without evidence. Turkish mode evaluates against Turkish language quality standards.

## Resume Mechanism

The pipeline is **fully resumable**. After each stage completes:

1. Output is saved to `outputs/{slug}/`
2. `state.json` is updated with the stage status and timestamp
3. On re-run, the orchestrator reads `state.json`, loads completed outputs from disk, and starts from the first pending stage

**state.json example:**
```json
{
  "topic": "How AI is transforming digital marketing",
  "slug": "how-ai-is-transforming-digital-marketing",
  "language": "en",
  "stages": {
    "stage1": { "status": "completed", "timestamp": "2026-05-25T10:30:00.000Z" },
    "stage2": { "status": "completed", "timestamp": "2026-05-25T10:31:00.000Z" },
    "stage3": { "status": "failed", "timestamp": "2026-05-25T10:32:00.000Z", "error": "..." },
    "stage4": { "status": "pending", "timestamp": null },
    "critique": { "status": "pending", "timestamp": null }
  },
  "created_at": "2026-05-25T10:30:00.000Z"
}
```

## Error Handling

| Scenario | Strategy |
|---|---|
| **API network failure** | 3 retries with exponential backoff + jitter (1s → 4s → 16s) |
| **JSON parse failure** | stripMarkdownCodeFences → regex extraction → raw error dump to file |
| **Article truncation** | Word count check + sentence-end detection → 2 continuation retries |
| **Stage failure** | Marked as `failed` in state.json, pipeline exits; user can re-run to resume |
| **Atomic writes** | Write to `.tmp` file, then `rename()` — prevents partial files on crash |

## Project Structure

```
content-pipeline/
├── index.js                  # CLI entry point
├── src/
│   ├── config.js             # API key, model, paths, retry constants
│   ├── deepseek-client.js    # OpenAI SDK wrapper with retry + backoff
│   ├── serialization.js      # JSON safe parse, word counting, slug generation
│   ├── state-manager.js      # state.json CRUD, resume logic, atomic writes
│   ├── pipeline.js           # Orchestrator — stage dispatch, resume, final bundle
│   ├── prompts/
│   │   ├── stage1.js         # SEO Copywriter — titles + hooks
│   │   ├── stage2.js         # Content Strategist — selection + outline
│   │   ├── stage3.js         # Blog Writer — article + continuation prompt
│   │   ├── stage4.js         # SEO Specialist — meta package
│   │   └── critique.js       # Editor — scored review
│   └── stages/
│       ├── stage1-titles.js  # Validates ≥5 titles with title+hook fields
│       ├── stage2-outline.js # Validates selected_title, outline, ≥3 sections
│       ├── stage3-article.js # Continuation loop, word count validation
│       ├── stage4-seo.js     # Validates meta_title, meta_description, keywords
│       └── critique.js       # Validates overall_score, scores, line_edits
├── outputs/                  # Per-topic output (gitignored)
│   └── {topic-slug}/
│       ├── state.json
│       ├── stage1_titles.json
│       ├── stage2_outline.json
│       ├── stage3_article.md
│       ├── stage4_seo.json
│       ├── critique_report.json
│       └── final_bundle.json
└── .env.example              # API key template (never commit real keys)
```

## Tech Stack

| Dependency | Purpose |
|---|---|
| `openai` ^4.77 | OpenAI SDK (used with DeepSeek API endpoint) |
| `dotenv` ^16.4 | Loads `.env` into `process.env` |
| `chalk` ^5.4 | Color-coded terminal output |

**Model**: `deepseek-chat` via `https://api.deepseek.com`
