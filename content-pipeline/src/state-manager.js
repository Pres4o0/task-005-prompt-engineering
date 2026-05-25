import { readFile, writeFile, mkdir, rename, unlink } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { OUTPUT_DIR, STAGES, STAGE_FILE_MAP } from "./config.js";
import { slugify } from "./serialization.js";

function getTopicDir(slug) {
  return resolve(OUTPUT_DIR, slug);
}

function getStatePath(slug) {
  return resolve(getTopicDir(slug), "state.json");
}

function getStageOutputPath(slug, stage) {
  return resolve(getTopicDir(slug), STAGE_FILE_MAP[stage]);
}

function createInitialState(topic, language) {
  const slug = slugify(topic) || "untitled";
  const stages = {};
  for (const s of STAGES) {
    stages[s] = { status: "pending", timestamp: null };
  }
  return {
    topic,
    slug,
    language: language || "en",
    stages,
    created_at: new Date().toISOString(),
  };
}

async function loadState(slug) {
  const statePath = getStatePath(slug);
  if (!existsSync(statePath)) {
    return null;
  }
  const raw = await readFile(statePath, "utf-8");
  return JSON.parse(raw);
}

async function saveState(state) {
  const dir = getTopicDir(state.slug);
  if (!existsSync(dir)) {
    await mkdir(dir, { recursive: true });
  }
  const statePath = getStatePath(state.slug);
  await writeFile(statePath, JSON.stringify(state, null, 2), "utf-8");
}

function determineResumeStage(state, forceStage) {
  if (forceStage) {
    return forceStage;
  }
  const stageOrder = [...STAGES];
  for (const stage of stageOrder) {
    if (state.stages[stage].status !== "completed") {
      return stage;
    }
  }
  return null;
}

async function loadStageOutput(slug, stage) {
  const filePath = getStageOutputPath(slug, stage);
  if (!existsSync(filePath)) {
    return null;
  }
  const raw = await readFile(filePath, "utf-8");
  const isJson = stage !== "stage3";
  if (isJson) {
    try {
      return JSON.parse(raw);
    } catch {
      return raw;
    }
  }
  return raw;
}

async function saveStageOutput(slug, stage, data) {
  const dir = getTopicDir(slug);
  if (!existsSync(dir)) {
    await mkdir(dir, { recursive: true });
  }
  const filePath = getStageOutputPath(slug, stage);
  const tmpPath = filePath + ".tmp";

  const content =
    stage === "stage3" ? data : JSON.stringify(data, null, 2);

  await writeFile(tmpPath, content, "utf-8");
  await rename(tmpPath, filePath);
}

async function markStageCompleted(state, stage) {
  state.stages[stage] = {
    status: "completed",
    timestamp: new Date().toISOString(),
  };
  await saveState(state);
}

async function markStageFailed(state, stage, errorMessage) {
  state.stages[stage] = {
    status: "failed",
    timestamp: new Date().toISOString(),
    error: errorMessage,
  };
  await saveState(state);
}

async function saveRawError(slug, stage, rawResponse) {
  const dir = getTopicDir(slug);
  if (!existsSync(dir)) {
    await mkdir(dir, { recursive: true });
  }
  const errPath = resolve(dir, `${stage}_raw_error.txt`);
  await writeFile(errPath, rawResponse, "utf-8");
}

export {
  getTopicDir,
  getStatePath,
  getStageOutputPath,
  createInitialState,
  loadState,
  saveState,
  determineResumeStage,
  loadStageOutput,
  saveStageOutput,
  markStageCompleted,
  markStageFailed,
  saveRawError,
};
