import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve, basename, extname, dirname } from "node:path";
import "dotenv/config";
import { processMenu } from "./src/processor.js";

const OUTPUT_DIR = resolve(import.meta.dirname, "output");

function showUsage() {
  console.log("Usage: node index.js <menu-file.txt>");
  console.log("Example: node index.js menus/chinar.txt");
  process.exit(1);
}

function resolveOutputPath(inputPath) {
  const base = basename(inputPath, extname(inputPath));
  return resolve(OUTPUT_DIR, `${base}.json`);
}

async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.error("Error: No input file specified.");
    showUsage();
  }

  const inputPath = resolve(args[0]);

  if (!existsSync(inputPath)) {
    console.error(`Error: File not found: ${inputPath}`);
    process.exit(1);
  }

  if (!process.env.DEEPSEEK_API_KEY) {
    console.error(
      "Error: DEEPSEEK_API_KEY is not set.\n" +
        "Create a .env file in the project root with:\n" +
        "DEEPSEEK_API_KEY=sk-your-key-here"
    );
    process.exit(1);
  }

  console.log(`Reading: ${inputPath}`);

  const rawText = await readFile(inputPath, "utf-8");

  if (rawText.trim().length === 0) {
    console.error("Error: Input file is empty.");
    process.exit(1);
  }

  console.log(`Analyzing menu with DeepSeek API...`);
  const { items, warnings } = await processMenu(rawText);

  if (warnings.length > 0) {
    console.log(`\nWarnings (${warnings.length}):`);
    warnings.forEach((w) => console.log(`  - ${w}`));
  }

  await mkdir(OUTPUT_DIR, { recursive: true });

  const outputPath = resolveOutputPath(inputPath);
  const output = {
    source: basename(inputPath),
    total_items: items.length,
    created_at: new Date().toISOString(),
    items,
  };

  await writeFile(outputPath, JSON.stringify(output, null, 2), "utf-8");

  console.log(`\nDone! ${items.length} items written to: ${outputPath}`);
}

main().catch((err) => {
  console.error("Fatal error:", err.message);
  process.exit(1);
});
