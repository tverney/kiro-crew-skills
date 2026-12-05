#!/usr/bin/env node
// Captures full-page screenshots of app routes at each width and theme, and records
// console errors, page errors, HTTP status and horizontal overflow in report.json.
// Usage: node capture.mjs --tools <dir> --base <url> --out <dir>
//        [--paths /,/settings] [--widths 390,1280] [--themes light,dark] [--wait 1000]

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const usage =
  "Usage: node capture.mjs --tools <dir> --base <url> --out <dir> [--paths /,/a] [--widths 390,1280] [--themes light,dark] [--wait 1000]";
const opts = { paths: "/", widths: "390,1280", themes: "light,dark", wait: "1000" };
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i += 2) {
  const key = args[i]?.replace(/^--/, "");
  if (!["tools", "base", "out", "paths", "widths", "themes", "wait"].includes(key) || args[i + 1] === undefined) {
    console.error(usage);
    process.exit(2);
  }
  opts[key] = args[i + 1];
}
if (!opts.tools || !opts.base || !opts.out) {
  console.error(usage);
  process.exit(2);
}
const base = new URL(opts.base);
if (!["http:", "https:"].includes(base.protocol)) {
  console.error("--base must be an http or https URL.");
  process.exit(2);
}
const widths = opts.widths.split(",").map(Number);
const themes = opts.themes.split(",");
if (widths.some((w) => !Number.isInteger(w) || w < 200 || w > 3000) || themes.some((t) => !["light", "dark"].includes(t))) {
  console.error("--widths are integers from 200 to 3000; --themes are light and/or dark.");
  process.exit(2);
}

let chromium;
try {
  ({ chromium } = createRequire(path.join(path.resolve(opts.tools), "package.json"))("playwright"));
} catch {
  console.error(`Playwright is not installed in ${opts.tools}. Run: npm install --prefix ${opts.tools} playwright`);
  process.exit(2);
}
let browser;
try {
  browser = await chromium.launch({ channel: "chrome" });
} catch {
  try {
    browser = await chromium.launch();
  } catch {
    console.error(`No browser found. Install Chrome, or run: npx --prefix ${opts.tools} playwright install chromium`);
    process.exit(2);
  }
}

/** Returns a file-name-safe slug for a route path. */
const slug = (p) => p.replace(/^\/+|\/+$/g, "").replace(/[^A-Za-z0-9]+/g, "-") || "home";

fs.mkdirSync(opts.out, { recursive: true });
const results = [];
for (const route of opts.paths.split(",")) {
  for (const width of widths) {
    for (const theme of themes) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme });
      // Class-based themes (next-themes and similar) read localStorage or a root class.
      await context.addInitScript((t) => {
        try {
          localStorage.setItem("theme", t);
        } catch {}
        document.addEventListener("DOMContentLoaded", () => {
          document.documentElement.classList.toggle("dark", t === "dark");
          document.documentElement.dataset.theme = t;
        });
      }, theme);
      const page = await context.newPage();
      const errors = [];
      page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
      page.on("pageerror", (e) => errors.push(`page: ${e.message}`));
      const file = path.join(opts.out, `${slug(route)}_${width}_${theme}.png`);
      const entry = { route, width, theme, file, status: null, overflowPx: null, errors };
      try {
        const response = await page.goto(new URL(route, base).href, { waitUntil: "networkidle", timeout: 60000 });
        entry.status = response ? response.status() : null;
        await page.waitForTimeout(Number(opts.wait));
        entry.overflowPx = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        await page.screenshot({ path: file, fullPage: true });
      } catch (e) {
        errors.push(`navigation: ${e.message.split("\n")[0]}`);
        entry.file = null;
      }
      results.push(entry);
      const flags = [entry.status && entry.status >= 400 ? `HTTP ${entry.status}` : "", entry.overflowPx > 0 ? `overflow +${entry.overflowPx}px` : "", errors.length ? `${errors.length} error(s)` : ""].filter(Boolean);
      console.log(`${route} ${width} ${theme}: ${entry.file ?? "no capture"}${flags.length ? `  [${flags.join(", ")}]` : ""}`);
      await context.close();
    }
  }
}
await browser.close();
fs.writeFileSync(path.join(opts.out, "report.json"), JSON.stringify(results, null, 2) + "\n");
console.log(`Report: ${path.join(opts.out, "report.json")}`);
process.exit(results.some((r) => !r.file) ? 1 : 0);
