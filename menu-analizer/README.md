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

> **Security:** `.env` is gitignored. Never commit real API keys. Use `.env.example` as a template.

## Usage

```bash
node index.js menus/chinar.txt
```

Output is written to `output/chinar.json`.

## Sample Input/Output

### Input (`menus/chinar.txt` — Bulgarian restaurant menu)

```
САЛАТА 250 гр.
Зелена салата с дресинг от горчица и балсамико
EUR: 5.00 | BGN: 9.80

СУПА
Супа от тиква с кокосово мляко
EUR: 4.50 | BGN: 8.80

ОСНОВНО
Ризото с аспержи и кладница
EUR: 5.00 | BGN: 9.80

Пиле със сос от маслини
EUR: 8.00 | BGN: 15.00
```

### Output (`output/chinar.json` — 10 extracted items)

```json
{
  "source": "chinar.txt",
  "total_items": 10,
  "created_at": "2026-05-23T18:00:21.296Z",
  "items": [
    {
      "name": "Зелена салата с дресинг от горчица и балсамико",
      "category": "salad",
      "price": 5.0,
      "currency": "EUR",
      "allergens": ["mustard", "sulfites"],
      "is_vegetarian": true,
      "en_translation": "Green salad with mustard and balsamic dressing"
    },
    {
      "name": "Ризото с аспержи и кладница",
      "category": "main",
      "price": 5.0,
      "currency": "EUR",
      "allergens": ["dairy", "gluten"],
      "is_vegetarian": true,
      "en_translation": "Risotto with asparagus and oyster mushroom"
    },
    {
      "name": "Пиле със сос от маслини",
      "category": "main",
      "price": 8.0,
      "currency": "EUR",
      "allergens": [],
      "is_vegetarian": false,
      "en_translation": "Chicken with olive sauce"
    }
  ]
}
```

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
├── output/
│   └── chinar.json        # Parsed sample output
├── .env.example           # API key template (never commit real keys)
└── .gitignore             # Ignores .env, node_modules/
```
