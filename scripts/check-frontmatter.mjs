// Checks every SKILL.md against the Kiro Crew layout and frontmatter rules.
// Usage: node scripts/check-frontmatter.mjs [directory]
import { readFileSync, readdirSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PROMOTED_BUCKETS, checkSkills } from "./lib/skill-rules.mjs";

const SKILL_FILE = "SKILL.md";
const SKIPPED_DIR = "node_modules";
// ignoreBOM keeps a leading BOM in the text, so the opening fence check sees it as Kiro Crew does.
const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

/**
 * Yields every SKILL.md below `dir`, skipping `node_modules` directories.
 * @param {string} dir Absolute directory to walk.
 * @param {string} rel `dir` relative to the report root, "/" separated.
 * @returns {Generator<{ abs: string, path: string }>}
 */
function* skillFiles(dir, rel) {
  const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  );
  for (const entry of entries) {
    const abs = join(dir, entry.name);
    const path = `${rel}/${entry.name}`;
    if (entry.isDirectory()) {
      if (entry.name !== SKIPPED_DIR) yield* skillFiles(abs, path);
    } else if (entry.name === SKILL_FILE) {
      yield { abs, path };
    }
  }
}

/** Reads a file as strict UTF-8; returns null when it cannot be read or decoded. */
function readUtf8(abs) {
  try {
    return decoder.decode(readFileSync(abs));
  } catch {
    return null;
  }
}

/** Whether `abs` names an existing directory. */
function isDirectory(abs) {
  try {
    return statSync(abs).isDirectory();
  } catch {
    return false;
  }
}

const args = process.argv.slice(2);
if (args.length > 1) {
  console.error("Usage: node scripts/check-frontmatter.mjs [directory]");
  process.exit(1);
}

const repo = dirname(dirname(fileURLToPath(import.meta.url)));
const target = args.length === 1 ? resolve(process.cwd(), args[0]) : join(repo, "skills");
const top = basename(target);
const buckets = args.length === 1 ? [top] : PROMOTED_BUCKETS;

if (!isDirectory(target)) {
  console.error(`Directory not found: ${target}`);
  process.exit(1);
}

const files = [...skillFiles(target, top)]
  .filter(({ path }) => !path.split("/").includes(SKIPPED_DIR))
  .map(({ abs, path }) => ({ path, content: readUtf8(abs) }));

const failures = checkSkills(files, buckets);
if (failures.length > 0) {
  for (const { path, rule, message } of failures) console.error(`${path}: ${rule} ${message}`);
  process.exit(1);
}
console.log(`All ${files.length} SKILL.md files pass the Kiro Crew frontmatter checks.`);
