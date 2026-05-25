import Ajv from "ajv";

const VALID_CATEGORIES = [
  "appetizer",
  "main",
  "dessert",
  "drink",
  "soup",
  "salad",
  "side",
];

const menuItemSchema = {
  type: "object",
  required: [
    "name",
    "category",
    "price",
    "currency",
    "allergens",
    "is_vegetarian",
    "en_translation",
  ],
  additionalProperties: false,
  properties: {
    name: { type: "string", minLength: 1 },
    category: { type: "string", enum: VALID_CATEGORIES },
    price: { type: "number", minimum: 0 },
    currency: { type: "string", minLength: 3, maxLength: 3, pattern: "^[A-Z]{3}$" },
    allergens: {
      type: "array",
      items: { type: "string", minLength: 1 },
    },
    is_vegetarian: { type: "boolean" },
    en_translation: { type: "string", minLength: 1 },
  },
};

const menuArraySchema = {
  type: "array",
  items: menuItemSchema,
  minItems: 1,
};

const ajv = new Ajv({ allErrors: true });
const validateMenuArray = ajv.compile(menuArraySchema);
const validateMenuItem = ajv.compile(menuItemSchema);

/**
 * Validates a parsed menu array against the strict schema.
 * Returns { valid: true, data } or { valid: false, errors }.
 */
export function validateMenu(parsedMenu) {
  if (validateMenuArray(parsedMenu)) {
    return { valid: true, data: parsedMenu };
  }
  return { valid: false, errors: validateMenuArray.errors };
}

/**
 * Validates a single menu item. Used for filtering individual items.
 */
export function validateSingleItem(item) {
  return validateMenuItem(item);
}

export { menuItemSchema, VALID_CATEGORIES };
