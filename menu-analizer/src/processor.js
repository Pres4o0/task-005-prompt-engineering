import { analyzeMenu } from "./deepseek-client.js";
import { validateMenu, validateSingleItem } from "./schema.js";

/**
 * Full pipeline: raw text → DeepSeek API → schema validation → clean JSON array.
 * Returns { items, warnings } where items are valid entries and warnings detail any rejected ones.
 */
export async function processMenu(rawText) {
  const rawItems = await analyzeMenu(rawText);

  if (rawItems.length === 0) {
    return { items: [], warnings: ["No menu items were extracted from the input."] };
  }

  const validated = [];
  const warnings = [];

  for (let i = 0; i < rawItems.length; i++) {
    const item = rawItems[i];
    if (validateSingleItem(item)) {
      validated.push(item);
    } else {
      const name = item?.name || `item at index ${i}`;
      const reasons = validateSingleItem.errors
        ?.map((e) => `${e.instancePath} ${e.message}`)
        .join("; ");
      warnings.push(`Rejected "${name}": ${reasons}`);
    }
  }

  if (validated.length === 0) {
    warnings.push("All extracted items failed schema validation.");
  }

  return { items: validated, warnings };
}
