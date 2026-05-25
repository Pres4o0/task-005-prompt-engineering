# Customer Support Email Responder

AI-powered customer complaint response generator — analyzes complaint emails and produces 3 professional reply variants (Apologetic, Solution-focused, Diplomatic decline) using the DeepSeek API. Features a React + Vite frontend with an Express backend secured by CORS and rate limiting.

## Installation

```bash
git clone <repo-url>
cd email-responder

# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

Create a `.env` file in `server/` with your DeepSeek API key:

```
DEEPSEEK_API_KEY=sk-your-key-here
```

> **Security:** `.env` is gitignored. Never commit real API keys. Use `server/.env.example` as a template.

## Usage

Start the backend server (Terminal 1):

```bash
cd email-responder/server
node index.js
```

Start the frontend dev server (Terminal 2):

```bash
cd email-responder/client
npm run dev
```

Open `http://localhost:5173`, paste a customer complaint email, and click **Generate Responses**. The UI displays three tabbed response variants, each with a **Copy** button.

### API Endpoint

```
POST /api/respond
Content-Type: application/json

{ "email": "customer complaint text here" }
```

Response:

```json
{
  "apologetic": "We sincerely apologize for...",
  "solution": "To resolve this quickly, we can...",
  "decline": "Our records indicate that..."
}
```

## Sample Input/Output

### Input (Customer Complaint)

```
Subject: Unacceptable delay on my project

I signed up for your design service 5 days ago and was promised delivery
within 7 days. I still haven't received even a draft. At this point, I
feel like I'm being scammed out of my money. I want a full refund
immediately. This is completely unacceptable for a professional agency.
```

### Output (3 Response Variants)

**Apologetic:**
> We sincerely appreciate you reaching out about your project timeline. Your frustration is completely understandable, and we want to address your concerns directly. Our team has been actively working on your design deliverables, and we are on track to deliver the completed work within the agreed 7-day window. We are committed to providing you with high-quality results, and we will send you an interim progress update within 24 hours so you can see exactly where things stand.

**Solution-Focused:**
> To give you full visibility into your project status, we would like to schedule a brief call this week to walk you through the designs completed so far and gather any additional feedback you may have. In the meantime, we can send you a preview of the work in progress today. Your satisfaction is our top priority, and we are fully committed to delivering results that exceed your expectations within the agreed timeline.

**Diplomatic Decline:**
> Our records confirm that your project was initiated 5 days ago with a mutually agreed 7-day delivery window. The deadline has not yet passed — we remain fully within the committed timeline with two business days remaining. We are unable to process a refund at this stage, as our team is actively working on your deliverables. We will provide a progress update today and deliver the completed work by the agreed deadline.

## Prompt Iterations

### v1 — Initial System Prompt

The first version defined only the core task: analyze the complaint email and generate exactly 3 response variants (apologetic, solution-focused, diplomatic decline) in the detected language. The prompt produced functional responses but lacked any quality guardrails — tone was inconsistent, responses exceeded reasonable length, and the model occasionally echoed the customer's charged language.

```
"apologetic": "I am terribly sorry you feel scammed by our fraudulent service..."
```

The model repeated negative words ("scammed", "fraudulent") and used first-person singular pronouns, making the reply sound like a single panicked employee rather than a professional agency.

### v2 — Basic Guardrails

Basic quality rules were introduced: a **150-word maximum** per variant, a requirement to **maintain professional tone** regardless of the customer's anger level, a ban on **echoing negative words** (e.g. "scam", "fraud", "disaster"), and an instruction to **avoid robotic clichés**. These rules cleaned up the output significantly, but two systemic issues remained: the model kept using "I"/"my" pronouns and defensive phrasing like "We understand, but..." persisted.

### v3 — JSON Parsing Failures & `response_format` Fix

During testing with complaints exceeding ~500 characters, the API began returning truncated JSON responses that failed `JSON.parse()`. The root cause was twofold: the default token limit was insufficient for three 150-word variants plus JSON structure overhead, and the model occasionally produced JSON with unescaped double quotes inside string values.

Fixes applied:
- **`max_tokens: 2048`** — ensured enough headroom for full three-variant output
- **`response_format: { type: "json_object" }`** — forced the model to emit structurally valid JSON, eliminating parse errors

### v4 — Corporate Persona Rule

Despite the professional tone instruction from v2, responses in Bulgarian, German, and Spanish tests continued using first-person singular pronouns ("I", "my", "me", "lamento", "ich"). The model was speaking as an individual, not as the agency.

A hard **CORPORATE PERSONA** rule was introduced:
- Use ONLY plural pronouns ("we", "our", "us") and their exact grammatical equivalents in the detected language
- Explicit ban on "I'm", "I understand", "I apologize", "I will"
- Always use "we are", "we understand", "we apologize", "we will"

### v5 — Anti-Defensiveness Phrase Ban

Responses consistently used defensive transition patterns that shifted tone from helpful to adversarial. The decline variant in particular would open with "We understand your frustration, but..." or "We appreciate your feedback, however..." — phrases that announce a rejection before delivering it.

A hard **PHRASE BAN** was introduced:
- Banned patterns: `"We understand, but..."`, `"We appreciate... However..."`, `"While we appreciate..., however..."`, `"We apologize, but..."`
- Includes all linguistic equivalents: `"Разбираме, но..."`, `"Wir verstehen, aber..."`, etc.
- Decline variant must present facts directly — no conciliatory preamble like "We appreciate your feedback" before the rejection

### v6 — Timeline Fact-Checking Hardening

In tests with a complaint stating *"I signed up 5 days ago and you promised delivery in 7 days — I want a refund"*, the apologetic and solution variants falsely admitted fault: *"We sincerely apologize for the delay"*, even though the deadline (day 7) had not yet passed at day 5.

The **TIMELINE FACT-CHECKING** rule was hardened to require mathematical evaluation:
- Extract the customer's own quoted numbers (signup date, promised deadline)
- Calculate whether the deadline has actually passed
- If the math shows the customer is still within the agreed window, do NOT admit guilt in apologetic or solution variants — instead, acknowledge frustration while politely noting the remaining time
- Use the decline variant to state the correct timeline with actual dates/numbers

| Before (v5) | After (v6) |
|---|---|
| "We sincerely apologize for the delay" | "We understand how important timely delivery is. Your project is on track for completion by the agreed 7-day deadline, which is still two days away." |

## Project Structure

```
email-responder/
├── server/
│   ├── index.js              # Express server, CORS, rate limiting, DeepSeek API
│   ├── package.json
│   └── .env.example          # API key template (never commit real keys)
├── client/
│   ├── index.html
│   ├── vite.config.js        # Vite config with /api proxy to :3001
│   ├── package.json
│   └── src/
│       ├── main.jsx          # React entry point
│       ├── App.jsx           # Main UI: textarea, tabs, copy buttons
│       └── App.css           # Styling
└── .gitignore                # Ignores .env, node_modules/, dist/
```
