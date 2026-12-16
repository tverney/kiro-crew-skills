#!/usr/bin/env node
// Writes ~/.kiro/agents/tech-writer.json for this clone of the repo, and seeds the work
// folder's VOICE.md, AUTHOR.md, published.md and IDEAS.md from templates/ if they are missing.
// Usage: node agents/tech-writer/install.mjs [--work <dir>] [--force]

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "..", "..");
const usage = "Usage: node agents/tech-writer/install.mjs [--work <dir>] [--force]";

/** Expands a leading `~` and resolves *p* to an absolute path. */
function absolute(p) {
  const expanded = p === "~" || p.startsWith("~/") ? path.join(os.homedir(), p.slice(1)) : p;
  return path.resolve(expanded);
}

let work = path.join(os.homedir(), "tech-writing");
let force = false;
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--work" && args[i + 1]) work = absolute(args[++i]);
  else if (args[i] === "--force") force = true;
  else {
    console.error(usage);
    process.exit(1);
  }
}
for (const p of [repo, work]) {
  if (/['"\\]/.test(p)) {
    console.error(`Path ${p} contains a quote or backslash; use another folder.`);
    process.exit(1);
  }
}
if ((work + path.sep).startsWith(repo + path.sep)) {
  console.error("--work must be outside this repo, so your voice, rules and drafts never land in git.");
  process.exit(1);
}

const target = path.join(os.homedir(), ".kiro", "agents", "tech-writer.json");
if (fs.existsSync(target) && !force) {
  console.error(`${target} already exists. Compare it with the template, then rerun with --force to replace it.`);
  process.exit(1);
}

for (const dir of ["posts", "logs"]) fs.mkdirSync(path.join(work, dir), { recursive: true });
for (const file of ["VOICE.md", "AUTHOR.md", "published.md", "IDEAS.md"]) {
  const dest = path.join(work, file);
  if (fs.existsSync(dest)) continue;
  fs.copyFileSync(path.join(here, "templates", file), dest);
  console.log(`Seeded ${dest}`);
}

const prompt = [
  `Work folder (\`<work>\`): ${work}`,
  `Writing guide (\`<guide>\`): ${path.join(here, "WRITING-GUIDE.md")}`,
  `dev.to script (\`<devto>\`): ${path.join(here, "devto.mjs")}`,
  `Voice (\`<voice>\`): ${path.join(work, "VOICE.md")}`,
  `Author rules (\`<author>\`): ${path.join(work, "AUTHOR.md")}`,
  `Published posts (\`<published>\`): ${path.join(work, "published.md")}`,
  `Ideas (\`<ideas>\`): ${path.join(work, "IDEAS.md")}`,
  `Lessons (\`<lessons>\`): ${path.join(work, "LESSONS.md")}`,
  "",
  fs.readFileSync(path.join(here, "PROMPT.md"), "utf8"),
].join("\n");

/** Replaces the template placeholders in every string of *value*. */
function fill(value) {
  if (typeof value === "string") {
    if (value === "{{PROMPT}}") return prompt;
    return value.replaceAll("{{REPO}}", repo).replaceAll("{{WORK}}", work);
  }
  if (Array.isArray(value)) return value.map(fill);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fill(v)]));
  }
  return value;
}

const spec = fill(JSON.parse(fs.readFileSync(path.join(here, "tech-writer.template.json"), "utf8")));
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, JSON.stringify(spec, null, 2) + "\n", { mode: 0o600 });
console.log(`Wrote ${target}`);
console.log(`Work folder: ${work}`);
