import OpenAI from "openai";
import "dotenv/config";
import chalk from "chalk";
import { readFile } from "fs/promises";

const API_KEY = process.env.DEEPSEEK_API_KEY;
const BASE_URL = "https://api.deepseek.com";
const MODEL = "deepseek-chat";

if (!API_KEY) {
  console.error(
    chalk.red(
      "DEEPSEEK_API_KEY is not set. Create a .env file with DEEPSEEK_API_KEY=sk-your-key"
    )
  );
  process.exit(1);
}

const openai = new OpenAI({ apiKey: API_KEY, baseURL: BASE_URL });

const SYSTEM_PROMPT = `You are a senior JavaScript engineer with 10 years of experience reviewing code.
Think step by step before reviewing.

When reviewing the provided JavaScript source code, check for the following categories:

1. **bugs**: Logic errors, runtime errors, incorrect behavior, type coercion pitfalls, off-by-one errors, async/await misuse, incorrect conditionals, missing returns, undefined/null access, reference errors.
2. **security_issues**: Injection risks (eval, innerHTML), hardcoded secrets, unsafe regular expressions (ReDoS), path traversal, missing input validation, prototype pollution, insecure randomness.
3. **style_problems**: Poor naming, inconsistent formatting, missing error handling, unused variables, console.log left in production code, var instead of let/const, == instead of ===, callback hell, deeply nested code.
4. **refactor_suggestions**: Opportunities to improve readability, DRY violations, better use of modern JS features, performance improvements, replacing loops with array methods, extracting reusable functions.

Keep each thinking step concise — one short sentence per observation. Do not elaborate in the thinking array; save details for the finding descriptions.
Return ONLY valid JSON with no markdown formatting, no code fences, no explanation outside the JSON. The JSON structure must be exactly:

{
  "thinking": ["step-by-step analysis of the code", "each step as a separate string"],
  "bugs": [],
  "security_issues": [],
  "style_problems": [],
  "refactor_suggestions": []
}

Each finding in any category must follow this exact object format:
{
  "line": number,
  "severity": "low" | "medium" | "high",
  "description": "clear explanation of the issue",
  "suggested_fix": "concrete code example showing how to fix it"
}

Use line number 0 when the issue is file-wide rather than on a specific line.
If a category has no issues, return an empty array for it.
Be thorough but only report real issues — do not invent problems.`;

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

function severityColor(severity) {
  switch (severity) {
    case "high":
      return chalk.red.bold;
    case "medium":
      return chalk.yellow;
    case "low":
      return chalk.blue;
    default:
      return chalk.white;
  }
}

function printFinding(finding, index) {
  const color = severityColor(finding.severity);
  const label = `  #${index + 1}`;
  const lineInfo = `line ${finding.line}`;

  console.log(color(`${label} [${finding.severity.toUpperCase()}] ${lineInfo}:`));
  console.log(`    ${finding.description}`);
  console.log(chalk.green(`    Fix: ${finding.suggested_fix}`));
  console.log();
}

function printCategory(title, items) {
  if (items.length === 0) {
    console.log(chalk.green(`\n${title}: None found`));
    return;
  }

  console.log(chalk.bold.underline(`\n${title} (${items.length}):`));
  items.forEach((item, i) => printFinding(item, i));
}

function prettyPrint(review) {
  console.log(chalk.bold.cyan("\n=== CODE REVIEW REPORT ===\n"));

  if (review.thinking && review.thinking.length > 0) {
    console.log(chalk.dim("--- Chain of Thought ---"));
    review.thinking.forEach((step, i) => {
      console.log(chalk.dim(`  ${i + 1}. ${step}`));
    });
    console.log();
  }

  printCategory("Bugs", review.bugs || []);
  printCategory("Security Issues", review.security_issues || []);
  printCategory("Style Problems", review.style_problems || []);
  printCategory("Refactor Suggestions", review.refactor_suggestions || []);

  const total =
    (review.bugs?.length || 0) +
    (review.security_issues?.length || 0) +
    (review.style_problems?.length || 0) +
    (review.refactor_suggestions?.length || 0);

  if (total === 0) {
    console.log(chalk.green.bold("\nNo issues found. Code looks clean!"));
  } else {
    console.log(
      chalk.bold(`\nTotal issues found: ${total}`)
    );
  }
}

function validateResponse(json) {
  if (!json || typeof json !== "object") {
    throw new Error("Response is not a valid JSON object");
  }
  if (!Array.isArray(json.thinking)) {
    throw new Error('Response missing "thinking" array');
  }
  const categories = [
    "bugs",
    "security_issues",
    "style_problems",
    "refactor_suggestions",
  ];
  for (const cat of categories) {
    if (!Array.isArray(json[cat])) {
      throw new Error(`Response missing "${cat}" array`);
    }
    for (const finding of json[cat]) {
      if (typeof finding.line !== "number") {
        throw new Error(
          `Finding in "${cat}" is missing a numeric "line" field`
        );
      }
      if (
        !["low", "medium", "high"].includes(finding.severity)
      ) {
        throw new Error(
          `Finding in "${cat}" has invalid severity: "${finding.severity}"`
        );
      }
      if (typeof finding.description !== "string") {
        throw new Error(
          `Finding in "${cat}" is missing "description"`
        );
      }
      if (typeof finding.suggested_fix !== "string") {
        throw new Error(
          `Finding in "${cat}" is missing "suggested_fix"`
        );
      }
    }
  }
}

async function callAI(sourceCode) {
  const response = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: sourceCode },
    ],
    temperature: 0,
    max_tokens: 3000,
    response_format: { type: "json_object" }
  });

  const raw = response.choices[0]?.message?.content || "{}";
  const cleaned = stripMarkdownCodeFences(raw);

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    console.error(chalk.red("Failed to parse AI response as JSON."));
    console.error(chalk.dim("Raw response:"), raw.slice(0, 5000));
    process.exit(1);
  }

  validateResponse(parsed);
  return parsed;
}

async function main() {
  const filePath = process.argv[2];

  if (!filePath) {
    console.error(
      chalk.red("Usage: node reviewer.js <path-to-javascript-file>")
    );
    process.exit(1);
  }

  let sourceCode;
  try {
    sourceCode = await readFile(filePath, "utf-8");
  } catch (err) {
    console.error(
      chalk.red(`Failed to read file "${filePath}": ${err.message}`)
    );
    process.exit(1);
  }

  console.log(
    chalk.cyan(`Reviewing: ${filePath} (${sourceCode.length} bytes)`)
  );
  console.log(chalk.dim("Sending to AI for analysis..."));

  const review = await callAI(sourceCode);
  prettyPrint(review);
}

main().catch((err) => {
  console.error(chalk.red(`Unexpected error: ${err.message}`));
  process.exit(1);
});
