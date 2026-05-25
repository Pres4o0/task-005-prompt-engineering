# AI Code Reviewer

CLI tool that sends JavaScript source code to the DeepSeek API for an automated code review with color-coded terminal output. The AI acts as a senior JavaScript engineer and audits for bugs, security issues, style problems, and refactor suggestions.

## Installation

```bash
git clone <repo-url>
cd code-reviewer
npm install
```

Create a `.env` file in the project root with your DeepSeek API key:

```
DEEPSEEK_API_KEY=sk-your-key-here
```

> **Security:** `.env` is gitignored. Never commit real API keys. Use `.env.example` as a template.

## Usage

```bash
node reviewer.js path/to/your-code.js
```

Example:

```bash
node reviewer.js ../menu-analizer/src/deepseek-client.js
```

## Prompt Evolution

### v1 — Current System Prompt (Final)

The system prompt casts the AI as a **senior JavaScript engineer with 10 years of experience**. It uses chain-of-thought reasoning before categorizing findings into 4 dimensions:

| Category | What It Catches |
|---|---|
| **bugs** | Logic errors, runtime errors, type coercion, off-by-one, async/await misuse, null access |
| **security_issues** | eval/innerHTML injection, hardcoded secrets, ReDoS, path traversal, prototype pollution |
| **style_problems** | Poor naming, unused variables, `var` vs `let`, `==` vs `===`, callback hell |
| **refactor_suggestions** | DRY violations, modern JS opportunities, performance, loop-to-array-method conversions |

Each finding includes:
- **`line`**: The line number (use `0` for file-wide issues)
- **`severity`**: `"low"`, `"medium"`, or `"high"`
- **`description`**: Clear explanation of the issue
- **`suggested_fix`**: Concrete code example showing the fix

AI settings:
- **Model**: `deepseek-chat`
- **Temperature**: `0` (deterministic)
- **Max tokens**: `3000`
- **Response format**: `json_object`

## Sample Output

```
Reviewing: ../menu-analizer/src/deepseek-client.js (3456 bytes)
Sending to AI for analysis...

=== CODE REVIEW REPORT ===

--- Chain of Thought ---
  1. Scanning for potential injection vectors in string handling...
  2. Evaluating async/await patterns and error propagation...
  3. Assessing code organization and naming conventions...

Bugs (1):
  #1 [HIGH] line 65:
    Missing null check before accessing .length on split result
    Fix: `const lines = text.split('\n'); if (lines.length > 0) { ... }`

Security Issues (0):
  None found

Style Problems (2):
  #1 [MEDIUM] line 8:
    Global mutable state — `client` variable could be modified from outside
    Fix: Wrap `getClient()` in a closure with `let client` inside the function

  #2 [LOW] line 97:
    Console.log left in production code (chunk label log)
    Fix: Replace with structured logger or remove

Refactor Suggestions (1):
  #1 [MEDIUM] line 54:
    `splitText` could use regex-based splitting instead of manual while-loop
    Fix: `text.match(/.{1,8000}/g)` with newline-boundary awareness

Total issues found: 4
```

### Expected JSON Response from AI

```json
{
  "thinking": ["Checking variable scoping...", "Looking for null pointer risks..."],
  "bugs": [
    {
      "line": 65,
      "severity": "high",
      "description": "Missing null check before accessing .length on split result",
      "suggested_fix": "const lines = text.split('\\n'); if (lines.length > 0) { ... }"
    }
  ],
  "security_issues": [],
  "style_problems": [
    {
      "line": 8,
      "severity": "medium",
      "description": "Global mutable state — client variable could be modified from outside",
      "suggested_fix": "Wrap getClient() in a closure with let client inside the function"
    }
  ],
  "refactor_suggestions": []
}
```

## Project Structure

```
code-reviewer/
├── reviewer.js          # Main script — API client, validation, terminal output
├── package.json         # Dependencies: openai, dotenv, chalk
├── .env.example         # API key template (never commit real keys)
└── .gitignore           # Ignores .env, node_modules/
```

## Tech Stack

| Dependency | Purpose |
|---|---|
| `openai` ^4.77 | OpenAI SDK (used with DeepSeek API endpoint) |
| `dotenv` ^16.4 | Loads `.env` into `process.env` |
| `chalk` ^5.4 | Color-coded terminal output (red=HIGH, yellow=MEDIUM, blue=LOW) |

**Model**: `deepseek-chat` via `https://api.deepseek.com`
