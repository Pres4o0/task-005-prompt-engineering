# Menu Analyzer

Restaurant menu parser and translator — extracts unstructured menu text into structured JSON using the DeepSeek API.

## Installation

```bash
git clone <repo-url>
cd menu-analizer
npm install
```

Create a `.env` file in the project root with your DeepSeek API key:

```
DEEPSEEK_API_KEY=sk-your-key-here
```

## Usage

```bash
node index.js menus/chinar.txt
```

Output is written to `output/chinar.json`.

## Prompt Iterations

### v1 — Initial System Prompt

The first version defined the basic JSON schema and extraction rules: parse raw menu text, classify each item by category, detect price and currency, infer allergens and vegetarian status, and produce an English translation. The prompt was functional but had no guardrails for regional culinary terminology.

```json
{
  "name": "original dish name in its native language",
  "category": "one of: appetizer | main | dessert | drink | soup | salad | side",
  "price": 7.5,
  "currency": "EUR",
  "allergens": ["gluten", "dairy"],
  "is_vegetarian": false,
  "en_translation": "English translation of the dish name"
}
```

### v2 — Real-World Testing & Translation Error

When tested against a real Bulgarian menu (`menus/chinar.txt`), the AI mistranslated the mushroom **кладница** (*Pleurotus ostreatus*, oyster mushroom) as **"nettle"** — a completely unrelated plant. This exposed a critical gap: the model was guessing translations for rare regional ingredients based on superficial word similarity rather than culinary knowledge.

`Ризото с аспержи и кладница` → `"Risotto with asparagus and nettle"` **(wrong)**

### v3 — Final Prompt with Culinary Accuracy Rules

The system prompt was hardened with strict translation accuracy rules (Rule 10 in `src/deepseek-client.js`):

- Always use precise culinary terminology for rare regional ingredients
- Explicitly blacklist incorrect translations: **кладница = oyster mushroom, never nettle**
- Verify the exact culinary English equivalent for all Bulgarian and Turkish menu items
- Research correct botanical/culinary names rather than guessing

`Ризото с аспержи и кладница` → `"Risotto with asparagus and oyster mushroom"` **(correct)**

## Project Structure

```
menu-analizer/
├── index.js              # CLI entry point
├── src/
│   ├── deepseek-client.js # DeepSeek API client & SYSTEM_PROMPT
│   ├── processor.js       # Orchestrates analysis + validation
│   └── schema.js          # JSON Schema for validation
├── menus/
│   ├── chinar.txt         # Bulgarian menu (example input)
│   └── sample.txt         # English menu (example input)
└── output/
    └── chinar.json        # Parsed output
```
