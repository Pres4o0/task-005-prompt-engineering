import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import {
  loadState,
  saveState,
  createInitialState,
  determineResumeStage,
  loadStageOutput,
  saveStageOutput,
  markStageCompleted,
  markStageFailed,
  getTopicDir,
} from "./state-manager.js";
import { slugify, countWords } from "./serialization.js";
import { runStage1 } from "./stages/stage1-titles.js";
import { runStage2 } from "./stages/stage2-outline.js";
import { runStage3 } from "./stages/stage3-article.js";
import { runStage4 } from "./stages/stage4-seo.js";
import { runCritique } from "./stages/critique.js";

async function runPipeline({
  topic,
  language = "en",
  restart = false,
  forceStage = null,
  enableCritique = false,
  selectedTitleIndex = null,
}) {
  const slug = slugify(topic) || "untitled";

  let state = restart ? null : await loadState(slug);

  if (!state) {
    state = createInitialState(topic, language);
  }

  if (language !== state.language) {
    state.language = language;
    await saveState(state);
  }

  const resumeStage = forceStage || determineResumeStage(state, null);

  if (!resumeStage || resumeStage === "done") {
    console.log("All stages are already completed. Use --restart to re-run.");
    return;
  }

  console.log(`\nTopic: "${topic}"`);
  console.log(`Language: ${language === "tr" ? "Turkish" : "English"}`);
  console.log(`Slug: ${slug}`);
  console.log(`Starting from: ${resumeStage}`);
  if (enableCritique) console.log(`Critique mode: enabled`);
  console.log("");

  const stagesToRun = [];
  const stageOrder = ["stage1", "stage2", "stage3", "stage4", "critique"];
  let found = false;
  for (const s of stageOrder) {
    if (s === resumeStage) found = true;
    if (found) {
      if (s === "critique" && !enableCritique) continue;
      stagesToRun.push(s);
    }
  }

  let titlesData = null;
  let outlineData = null;
  let articleMarkdown = null;
  let seoData = null;
  let critiqueData = null;

  if (resumeStage !== "stage1") {
    titlesData = await loadStageOutput(slug, "stage1");
    console.log(`Loaded stage1 output from disk.`);
  }
  if (stagesToRun[0] !== "stage1" && stagesToRun[0] !== "stage2") {
    outlineData = await loadStageOutput(slug, "stage2");
    console.log(`Loaded stage2 output from disk.`);
  }
  if (
    stagesToRun[0] !== "stage1" &&
    stagesToRun[0] !== "stage2" &&
    stagesToRun[0] !== "stage3"
  ) {
    articleMarkdown = await loadStageOutput(slug, "stage3");
    console.log(`Loaded stage3 output from disk.`);
  }
  if (
    stagesToRun[0] !== "stage1" &&
    stagesToRun[0] !== "stage2" &&
    stagesToRun[0] !== "stage3" &&
    stagesToRun[0] !== "stage4"
  ) {
    seoData = await loadStageOutput(slug, "stage4");
    console.log(`Loaded stage4 output from disk.`);
  }

  for (const stage of stagesToRun) {
    console.log(`\n--- Running ${stage} ---`);

    switch (stage) {
      case "stage1": {
        console.log("  Generating 10 candidate titles...");
        const result = await runStage1(topic, language, slug);
        if (!result.success) {
          console.error(`  FAILED: ${result.error}`);
          await markStageFailed(state, stage, result.error);
          process.exit(1);
        }
        titlesData = result.data;
        await saveStageOutput(slug, stage, titlesData);
        await markStageCompleted(state, stage);
        console.log(`  Generated ${titlesData.titles.length} titles.`);

        if (!selectedTitleIndex) {
          console.log("\n  --- Candidate Titles ---");
          titlesData.titles.forEach((t) => {
            console.log(`  [${t.index}] ${t.title}`);
            console.log(`      Hook: ${t.hook}`);
          });
          console.log("\n  To continue automatically next time, use --title <index>");
          console.log("  Press Ctrl+C to stop, or the pipeline will auto-select title #1.");
        } else {
          console.log(`  Auto-selecting title #${selectedTitleIndex}`);
        }
        break;
      }

      case "stage2": {
        if (!titlesData) {
          console.error("  FAILED: No titles data available. Re-run from stage1.");
          process.exit(1);
        }
        const titleIdx = selectedTitleIndex || 1;
        console.log(`  Building outline for title #${titleIdx}...`);
        const result = await runStage2(titlesData, titleIdx, language, slug);
        if (!result.success) {
          console.error(`  FAILED: ${result.error}`);
          await markStageFailed(state, stage, result.error);
          process.exit(1);
        }
        outlineData = result.data;
        await saveStageOutput(slug, stage, outlineData);
        await markStageCompleted(state, stage);
        console.log(`  Outline created. Selected: "${outlineData.selected_title?.title}"`);
        console.log(`  Sections: ${outlineData.outline?.sections?.length || 0}`);
        break;
      }

      case "stage3": {
        if (!outlineData) {
          console.error("  FAILED: No outline data available. Re-run from stage2.");
          process.exit(1);
        }
        console.log("  Writing 1200-word blog post...");
        const result = await runStage3(outlineData, language, slug);
        if (!result.success) {
          console.error(`  FAILED: ${result.error}`);
          await markStageFailed(state, stage, result.error);
          process.exit(1);
        }
        articleMarkdown = result.data;
        await saveStageOutput(slug, stage, articleMarkdown);
        await markStageCompleted(state, stage);
        console.log(`  Blog post written: ${result.wordCount} words.`);
        if (result.warning) {
          console.warn(`  Warning: ${result.warning}`);
        }
        break;
      }

      case "stage4": {
        if (!articleMarkdown) {
          console.error("  FAILED: No article available. Re-run from stage3.");
          process.exit(1);
        }
        console.log("  Generating SEO meta package...");
        const result = await runStage4(articleMarkdown, language, slug);
        if (!result.success) {
          console.error(`  FAILED: ${result.error}`);
          await markStageFailed(state, stage, result.error);
          process.exit(1);
        }
        seoData = result.data;
        await saveStageOutput(slug, stage, seoData);
        await markStageCompleted(state, stage);
        console.log(`  SEO meta generated: ${seoData.keywords?.length || 0} keywords.`);
        break;
      }

      case "critique": {
        if (!articleMarkdown) {
          console.error("  FAILED: No article available for critique.");
          process.exit(1);
        }
        console.log("  Running editorial review...");
        const result = await runCritique(articleMarkdown, language, slug);
        if (!result.success) {
          console.error(`  FAILED: ${result.error}`);
          await markStageFailed(state, stage, result.error);
          process.exit(1);
        }
        critiqueData = result.data;
        await saveStageOutput(slug, stage, critiqueData);
        await markStageCompleted(state, stage);
        console.log(`  Critique score: ${critiqueData.overall_score}/10`);
        break;
      }
    }
  }

  if (articleMarkdown) {
    const dir = getTopicDir(slug);
    const finalPath = resolve(dir, "final_bundle.json");

    const bundle = {
      topic,
      language,
      generated_at: new Date().toISOString(),
      title: outlineData?.selected_title?.title || titlesData?.titles?.[0]?.title || topic,
      word_count: countWords(articleMarkdown),
      article: articleMarkdown,
      seo_meta: seoData || null,
      critique: critiqueData || null,
    };

    await writeFile(finalPath, JSON.stringify(bundle, null, 2), "utf-8");
    console.log(`\nFinal bundle saved to: ${finalPath}`);
  }

  console.log("\nPipeline complete.");
}

export { runPipeline };
