#!/usr/bin/env node
// Creates and updates dev.to articles as private drafts only, and lists the author's articles.
// Usage: node devto.mjs list
//        node devto.mjs create <post.md>
//        node devto.mjs update <article id> <post.md>
// The post file starts with front matter (title, description, tags, canonical_url, series,
// cover_image); the rest is the body. The API key comes from the macOS Keychain item
// "tech-writer-devto", else the DEVTO_API_KEY environment variable. It is never printed.

import fs from "node:fs";
import { spawnSync } from "node:child_process";

const SERVICE = "tech-writer-devto";
const ALLOWED_KEYS = new Set(["title", "description", "tags", "canonical_url", "series", "cover_image"]);
const usage = "Usage: node devto.mjs list | create <post.md> | update <article id> <post.md>";

// Tests may point the script at a loopback mock; nothing else can replace dev.to.
const override = process.env.TECH_WRITER_DEVTO_BASE;
if (override && !/^http:\/\/127\.0\.0\.1:\d{2,5}$/.test(override)) fail("TECH_WRITER_DEVTO_BASE may only be a 127.0.0.1 URL.");
const BASE = override || "https://dev.to";

/** Prints *message* to stderr and exits with *code*. */
function fail(message, code = 2) {
  console.error(`devto: ${message}`);
  process.exit(code);
}

/** Returns the dev.to API key from the Keychain or the environment. */
function apiKey() {
  if (process.platform === "darwin") {
    const r = spawnSync("/usr/bin/security", ["find-generic-password", "-s", SERVICE, "-w"], { encoding: "utf8" });
    if (r.status === 0 && r.stdout.trim()) return r.stdout.trim();
  }
  if (process.env.DEVTO_API_KEY?.trim()) return process.env.DEVTO_API_KEY.trim();
  fail(`no API key. On macOS run: security add-generic-password -a "$USER" -s ${SERVICE} -w   (it prompts for the key)`);
}

/** Calls the dev.to API and returns the parsed JSON body, or exits on an HTTP error. */
async function api(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      "api-key": apiKey(),
      accept: "application/vnd.forem.api-v1+json",
      "content-type": "application/json",
      "user-agent": "tech-writer-agent",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) fail(`${method} ${path} returned HTTP ${res.status}: ${text.slice(0, 300)}`, 1);
  return text ? JSON.parse(text) : null;
}

/** Splits *file* into front matter fields and the body, refusing anything that could publish. */
function readPost(file) {
  if (!file || !fs.existsSync(file)) fail(`post file ${file ?? "(none)"} not found.`);
  const text = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "");
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) fail("the post must start with front matter between two --- lines.");
  const fields = {};
  for (const line of m[1].split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const kv = line.match(/^([A-Za-z_]+)\s*:\s*(.*)$/);
    if (!kv) fail(`front matter line not understood: ${line}`);
    const key = kv[1].toLowerCase();
    if (key === "published") fail("published is not allowed: this script creates drafts only.");
    if (!ALLOWED_KEYS.has(key)) fail(`front matter key ${key} is not allowed. Allowed: ${[...ALLOWED_KEYS].join(", ")}.`);
    fields[key] = kv[2].trim().replace(/^(["'])(.*)\1$/, "$2");
  }
  const body = m[2].replace(/^\s+/, "");
  // dev.to reads front matter inside body_markdown too, so a second block could publish.
  if (body.startsWith("---")) fail("the body starts with another --- block; remove it.");
  if (!fields.title) fail("front matter needs a title.");
  if (!body.trim()) fail("the body is empty.");
  for (const key of ["canonical_url", "cover_image"]) {
    if (fields[key] && !/^https:\/\/\S+$/.test(fields[key])) fail(`${key} must be an https URL.`);
  }
  let tags = [];
  if (fields.tags) {
    tags = fields.tags.replace(/^\[|\]$/g, "").split(",").map((t) => t.trim().replace(/^(["'])(.*)\1$/, "$2").toLowerCase().replace(/[^a-z0-9]/g, "")).filter(Boolean);
    if (tags.length > 4) fail(`dev.to allows at most 4 tags; got ${tags.length}.`);
  }
  const article = { title: fields.title, body_markdown: body, published: false };
  if (fields.description) article.description = fields.description;
  if (tags.length) article.tags = tags.join(", ");
  if (fields.canonical_url) article.canonical_url = fields.canonical_url;
  if (fields.series) article.series = fields.series;
  if (fields.cover_image) article.main_image = fields.cover_image;
  return article;
}

/** Makes sure *article* is a draft; unpublishes it at once if dev.to published it anyway. */
async function ensureDraft(article) {
  if (article.published === false) return;
  console.error(`devto: WARNING: article ${article.id} came back published. Reverting it to a draft.`);
  const back = await api("PUT", `/api/articles/${article.id}`, { article: { published: false } });
  if (back.published !== false) fail(`article ${article.id} is still published: unpublish it on dev.to now.`, 3);
  fail(`article ${article.id} was published by dev.to and has been reverted to a draft. Check it on dev.to.`, 3);
}

/** Returns every unpublished article of the author. */
async function drafts() {
  const out = [];
  for (let page = 1; page <= 20; page++) {
    const batch = await api("GET", `/api/articles/me/unpublished?per_page=1000&page=${page}`);
    out.push(...batch);
    if (batch.length < 1000) break;
  }
  return out;
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === "list" && args.length === 0) {
  const all = await api("GET", "/api/articles/me/all?per_page=1000");
  console.log(["id", "state", "published_at", "views", "reactions", "comments", "title", "url"].join("\t"));
  for (const a of all) {
    const views = a.page_views_count ?? "-";
    const reactions = a.public_reactions_count ?? a.positive_reactions_count ?? "-";
    console.log([a.id, a.published ? "published" : "draft", a.published_at ?? "-", views, reactions, a.comments_count ?? "-", a.title, a.url].join("\t"));
  }
} else if (cmd === "create" && args.length === 1) {
  const article = readPost(args[0]);
  const made = await api("POST", "/api/articles", { article });
  await ensureDraft(made);
  console.log(JSON.stringify({ id: made.id, state: "draft", title: made.title, dashboard: "https://dev.to/dashboard" }));
} else if (cmd === "update" && args.length === 2) {
  const id = Number(args[0]);
  if (!Number.isInteger(id) || id <= 0) fail("the article id must be a positive integer.");
  const article = readPost(args[1]);
  if (!(await drafts()).some((a) => a.id === id)) fail(`article ${id} is not one of your drafts; only drafts can be updated.`);
  const made = await api("PUT", `/api/articles/${id}`, { article });
  await ensureDraft(made);
  console.log(JSON.stringify({ id: made.id, state: "draft", title: made.title, dashboard: "https://dev.to/dashboard" }));
} else {
  fail(usage);
}
