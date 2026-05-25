import { resolve } from "node:path";

const API_KEY = process.env.DEEPSEEK_API_KEY;
const BASE_URL = "https://api.deepseek.com";
const MODEL = "deepseek-chat";

const MAX_TOKENS_ARTICLE = 4096;
const MAX_RETRIES = 3;
const RETRY_DELAYS_MS = [1000, 4000, 16000];

const OUTPUT_DIR = resolve(import.meta.dirname, "..", "outputs");

const STAGES = ["stage1", "stage2", "stage3", "stage4", "critique"];

const STAGE_FILE_MAP = {
  stage1: "stage1_titles.json",
  stage2: "stage2_outline.json",
  stage3: "stage3_article.md",
  stage4: "stage4_seo.json",
  critique: "critique_report.json",
};

export {
  API_KEY,
  BASE_URL,
  MODEL,
  MAX_TOKENS_ARTICLE,
  MAX_RETRIES,
  RETRY_DELAYS_MS,
  OUTPUT_DIR,
  STAGES,
  STAGE_FILE_MAP,
};
