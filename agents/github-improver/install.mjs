#!/usr/bin/env node
// Writes ~/.kiro/agents/github-improver.json for this clone of the repo.
// Usage: node agents/github-improver/install.mjs [--work <dir>] [--force]

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "..", "..");

/** Expands a leading `~` and resolves *p* to an absolute path. */
function absolute(p) {
  const expanded = p === "~" || p.startsWith("~/") ? path.join(os.homedir(), p.slice(1)) : p;
  return path.resolve(expanded);
}

const args = process.argv.slice(2);
let work = path.join(os.homedir(), "codebase-improvements");
let force = false;
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--work" && args[i + 1]) work = absolute(args[++i]);
  else if (args[i] === "--force") force = true;
  else {
    console.error("Usage: node agents/github-improver/install.mjs [--work <dir>] [--force]");
    process.exit(1);
  }
}

for (const p of [repo, work]) {
  if (/['"\\]/.test(p)) {
    console.error(`Path ${p} contains a quote or backslash; use another folder.`);
    process.exit(1);
  }
}

const target = path.join(os.homedir(), ".kiro", "agents", "github-improver.json");
if (fs.existsSync(target) && !force) {
  console.error(`${target} already exists. Compare it with the template, then rerun with --force to replace it.`);
  process.exit(1);
}

const prompt = [
  `Work folder (\`<work>\`): ${work}`,
  `DRY brief (\`<dry>\`): ${path.join(here, "DRY.md")}`,
  `Report format (\`<format>\`): ${path.join(here, "REPORT-FORMAT.md")}`,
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

const spec = fill(JSON.parse(fs.readFileSync(path.join(here, "github-improver.template.json"), "utf8")));
for (const dir of ["checkouts", "logs"]) fs.mkdirSync(path.join(work, dir), { recursive: true });
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, JSON.stringify(spec, null, 2) + "\n", { mode: 0o600 });
console.log(`Wrote ${target}`);
console.log(`Work folder: ${work}`);
