#!/usr/bin/env node
// Writes ~/.kiro/agents/github-ux-designer.json for this clone of the repo, after fetching
// the shadcn skill and the UX/UI kit at pinned commits and installing Playwright.
// Usage: node agents/github-ux-designer/install.mjs [--work <dir>] [--vendor <dir>] [--no-tools] [--force]

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

/** Third-party sources, pinned to exact commits. Change a pin only after reading its diff. */
const PINS = {
  kit: {
    name: "UX/UI Agent Skills v3.1.1 (MIT)",
    url: "https://github.com/plugin87/ux-ui-agent-skills.git",
    commit: "d0ee2fa38edea5eba0b3d3a4a43f6b7e9ab923a6",
    sparse: null,
  },
  shadcn: {
    name: "shadcn/ui skills (MIT)",
    url: "https://github.com/shadcn-ui/ui.git",
    commit: "28ec0d7ad085fac9a03605318684cc8faa29917b",
    sparse: ["skills/shadcn"],
  },
};
const PLAYWRIGHT = "1.65.2";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "..", "..");
const usage = "Usage: node agents/github-ux-designer/install.mjs [--work <dir>] [--vendor <dir>] [--no-tools] [--force]";

/** Expands a leading `~` and resolves *p* to an absolute path. */
function absolute(p) {
  const expanded = p === "~" || p.startsWith("~/") ? path.join(os.homedir(), p.slice(1)) : p;
  return path.resolve(expanded);
}

/** Runs *cmd* with *args* (no shell) and returns its stdout, or exits with its stderr. */
function run(cmd, args, cwd) {
  const r = spawnSync(cmd, args, { cwd, encoding: "utf8" });
  if (r.status !== 0) {
    console.error(`${cmd} ${args.join(" ")} failed:\n${(r.stderr || r.stdout || r.error?.message || "").trim()}`);
    process.exit(1);
  }
  return r.stdout.trim();
}

/** Checks out *pin* in *dir* at its exact commit, fetching only that commit. */
function fetchPinned(dir, pin) {
  if (!fs.existsSync(path.join(dir, ".git"))) {
    fs.mkdirSync(dir, { recursive: true });
    run("git", ["init", "-q"], dir);
    run("git", ["remote", "add", "origin", pin.url], dir);
    if (pin.sparse) run("git", ["sparse-checkout", "set", ...pin.sparse], dir);
  } else if (run("git", ["rev-parse", "HEAD"], dir) === pin.commit) {
    return;
  } else if (run("git", ["status", "--porcelain"], dir)) {
    console.error(`${dir} has local changes. Remove the folder and run the installer again.`);
    process.exit(1);
  }
  const filter = pin.sparse ? ["--filter=blob:none"] : [];
  run("git", ["fetch", "-q", "--depth", "1", ...filter, "origin", pin.commit], dir);
  run("git", ["checkout", "-q", "--detach", "FETCH_HEAD"], dir);
  const head = run("git", ["rev-parse", "HEAD"], dir);
  if (head !== pin.commit) {
    console.error(`${dir} is at ${head}, expected ${pin.commit}.`);
    process.exit(1);
  }
}

const opts = {
  work: path.join(os.homedir(), "ux-improvements"),
  vendor: path.join(os.homedir(), ".local", "share", "github-ux-designer"),
  tools: true,
  force: false,
};
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i++) {
  if ((args[i] === "--work" || args[i] === "--vendor") && args[i + 1]) opts[args[i].slice(2)] = absolute(args[++i]);
  else if (args[i] === "--no-tools") opts.tools = false;
  else if (args[i] === "--force") opts.force = true;
  else {
    console.error(usage);
    process.exit(1);
  }
}
for (const p of [repo, opts.work, opts.vendor]) {
  if (/['"\\]/.test(p)) {
    console.error(`Path ${p} contains a quote or backslash; use another folder.`);
    process.exit(1);
  }
}
const workReal = path.resolve(opts.work) + path.sep;
if ((path.resolve(opts.vendor) + path.sep).startsWith(workReal)) {
  console.error("--vendor must be outside --work, so the agent cannot change the scripts it runs.");
  process.exit(1);
}

const target = path.join(os.homedir(), ".kiro", "agents", "github-ux-designer.json");
if (fs.existsSync(target) && !opts.force) {
  console.error(`${target} already exists. Compare it with the template, then rerun with --force to replace it.`);
  process.exit(1);
}

const kit = path.join(opts.vendor, "ux-ui-agent-skills");
const shadcnRoot = path.join(opts.vendor, "shadcn-ui");
const shadcn = path.join(shadcnRoot, "skills", "shadcn");
const tools = path.join(opts.vendor, "tools");
console.log(`Fetching ${PINS.kit.name} at ${PINS.kit.commit.slice(0, 7)}`);
fetchPinned(kit, PINS.kit);
console.log(`Fetching ${PINS.shadcn.name} at ${PINS.shadcn.commit.slice(0, 7)}`);
fetchPinned(shadcnRoot, PINS.shadcn);
if (opts.tools) {
  fs.mkdirSync(tools, { recursive: true });
  const pkg = path.join(tools, "package.json");
  if (!fs.existsSync(pkg)) fs.writeFileSync(pkg, JSON.stringify({ private: true }, null, 2) + "\n");
  console.log(`Installing playwright@${PLAYWRIGHT} in ${tools}`);
  run("npm", ["install", "--prefix", tools, "--no-audit", "--no-fund", "--save-exact", `playwright@${PLAYWRIGHT}`]);
}

const prompt = [
  `Work folder (\`<work>\`): ${opts.work}`,
  `UI brief (\`<brief>\`): ${path.join(here, "UI-BRIEF.md")}`,
  `Report format (\`<format>\`): ${path.join(repo, "agents", "github-improver", "REPORT-FORMAT.md")}`,
  `Capture script (\`<capture>\`): ${path.join(here, "capture.mjs")}`,
  `Playwright folder (\`<tools>\`): ${tools}`,
  `UX/UI kit (\`<kit>\`): ${kit} (${PINS.kit.name}, commit ${PINS.kit.commit})`,
  `shadcn skill (\`<shadcn>\`): ${shadcn} (commit ${PINS.shadcn.commit})`,
  "",
  fs.readFileSync(path.join(here, "PROMPT.md"), "utf8"),
].join("\n");

const values = {
  "{{REPO}}": repo,
  "{{WORK}}": opts.work,
  "{{KIT}}": kit,
  "{{KIT_SKILLS}}": path.join(kit, ".claude", "skills"),
  "{{SHADCN}}": shadcn,
};
/** Replaces the template placeholders in every string of *value*. */
function fill(value) {
  if (typeof value === "string") {
    if (value === "{{PROMPT}}") return prompt;
    return Object.entries(values).reduce((s, [k, v]) => s.replaceAll(k, v), value);
  }
  if (Array.isArray(value)) return value.map(fill);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fill(v)]));
  }
  return value;
}

const spec = fill(JSON.parse(fs.readFileSync(path.join(here, "github-ux-designer.template.json"), "utf8")));
for (const r of spec.resources) {
  const file = r.replace(/^(file|skill):\/\//, "");
  if (!fs.existsSync(file)) {
    console.error(`Resource ${file} is missing; the pinned sources may have moved it.`);
    process.exit(1);
  }
}
for (const dir of ["checkouts", "captures", "inbox", "logs"]) fs.mkdirSync(path.join(opts.work, dir), { recursive: true });
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, JSON.stringify(spec, null, 2) + "\n", { mode: 0o600 });
console.log(`Wrote ${target}`);
console.log(`Work folder: ${opts.work}`);
console.log(`Pinned sources and Playwright: ${opts.vendor}`);
