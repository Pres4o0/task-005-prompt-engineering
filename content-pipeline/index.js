import "dotenv/config";
import chalk from "chalk";
import { runPipeline } from "./src/pipeline.js";

function showUsage() {
  console.log(`
${chalk.bold.cyan("Multi-Stage Content Generation Pipeline")}
${chalk.dim("Generates SEO-optimized 1200-word blog posts using the DeepSeek API")}

${chalk.bold("Usage:")}
  node index.js "${chalk.italic("<topic>")}" [options]

${chalk.bold("Options:")}
  ${chalk.yellow("--lang, -l <en|tr>")}      Output language (default: en)
                          tr = Turkish for UnbelievableDigital blog
  ${chalk.yellow("--restart")}                Ignore saved state, start from scratch
  ${chalk.yellow("--from <stage>")}           Force start from specific stage
                          Values: stage1 | stage2 | stage3 | stage4 | critique
  ${chalk.yellow("--critique, -c")}           Enable editorial self-critique stage
  ${chalk.yellow("--title <index>")}          Pre-select title index (1-based, skip prompt)
  ${chalk.yellow("--help, -h")}               Show this help message

${chalk.bold("Examples:")}
  node index.js "How AI is transforming digital marketing"
  node index.js "AI in healthcare 2026" --lang tr --critique
  node index.js "AI in healthcare 2026" --from stage3
  node index.js "My blog topic" --restart --title 3

${chalk.bold("Output:")}
  All files are saved to ${chalk.dim("./outputs/<topic-slug>/")}
    stage1_titles.json   — 10 candidate titles with hooks
    stage2_outline.json  — Selected title + detailed outline
    stage3_article.md    — Full 1200-word blog post (Markdown)
    stage4_seo.json      — SEO meta package (title, description, keywords, OG)
    critique_report.json — Editorial review (if --critique enabled)
    final_bundle.json    — Combined deliverable
    state.json           — Progress tracker for resumption
`);
}

function parseArgs(args) {
  const options = {
    topic: null,
    language: "en",
    restart: false,
    forceStage: null,
    enableCritique: false,
    selectedTitleIndex: null,
  };

  let i = 0;
  while (i < args.length) {
    const arg = args[i];

    switch (arg) {
      case "--help":
      case "-h":
        showUsage();
        process.exit(0);
      case "--lang":
      case "-l":
        options.language = args[++i];
        if (!["en", "tr"].includes(options.language)) {
          console.error(chalk.red(`Invalid language: ${options.language}. Use "en" or "tr".`));
          process.exit(1);
        }
        break;
      case "--restart":
        options.restart = true;
        break;
      case "--from":
        options.forceStage = args[++i];
        if (!["stage1", "stage2", "stage3", "stage4", "critique"].includes(options.forceStage)) {
          console.error(chalk.red(`Invalid stage: ${options.forceStage}. Use stage1-stage4 or critique.`));
          process.exit(1);
        }
        break;
      case "--critique":
      case "-c":
        options.enableCritique = true;
        break;
      case "--title":
        options.selectedTitleIndex = parseInt(args[++i], 10);
        if (isNaN(options.selectedTitleIndex) || options.selectedTitleIndex < 1 || options.selectedTitleIndex > 10) {
          console.error(chalk.red(`Invalid title index: ${args[i]}. Must be 1-10.`));
          process.exit(1);
        }
        break;
      default:
        if (!arg.startsWith("-") && !options.topic) {
          options.topic = arg;
        } else if (arg.startsWith("-")) {
          console.error(chalk.red(`Unknown option: ${arg}`));
          showUsage();
          process.exit(1);
        }
        break;
    }
    i++;
  }

  return options;
}

async function main() {
  const args = process.argv.slice(2);
  const options = parseArgs(args);

  if (!options.topic) {
    console.error(chalk.red("Error: No topic specified."));
    showUsage();
    process.exit(1);
  }

  if (!process.env.DEEPSEEK_API_KEY) {
    console.error(
      chalk.red(
        "Error: DEEPSEEK_API_KEY is not set.\n" +
          "Create a .env file in the project root with:\n" +
          "DEEPSEEK_API_KEY=sk-your-key-here"
      )
    );
    process.exit(1);
  }

  console.log(chalk.bold.cyan("\n=== Content Generation Pipeline ===\n"));

  try {
    await runPipeline(options);
  } catch (err) {
    console.error(chalk.red(`\nFatal error: ${err.message}`));
    if (process.env.DEBUG) {
      console.error(chalk.dim(err.stack));
    }
    process.exit(1);
  }
}

main();
