// Kiro Crew layout and frontmatter rules, shared by the checker and its tests.
// Pure functions only: callers read the files and pass their contents in.
import { parseDocument } from "yaml";

/** Top-level frontmatter keys Kiro Crew reads. */
export const ALLOWED_KEYS = new Set([
  "name", "description", "triggers", "inject_on_trigger",
  "always", "inclusion", "repo_scope", "kind", "version",
]);

/** Bucket folders listed as Kiro Crew extra paths. */
export const PROMOTED_BUCKETS = ["skills/engineering", "skills/productivity"];

/** Literal that starts the description of every user-invoked skill. */
export const USER_INVOKED_MARKER =
  "User-invoked only: run this skill only when the user names it.";

const SKILL_FILE = "SKILL.md";
const VENDORED_DIRS = new Set(["node_modules", "__pycache__", "site-packages"]);
const MAX_TRIGGERS = 10;
const MAX_TRIGGER_CHARS = 60;
// "Use when" as whole words, so "because when" or "reuse when" do not count.
const USE_WHEN = /(?<![A-Za-z0-9])use\s+when(?![A-Za-z0-9])/i;
const CLAUSE_END = /\.(?=\s|$)/;

/** Splits a "/" path into segments, keeping "/" as the first segment of an absolute path. */
function segments(path) {
  const text = String(path);
  const parts = text.split("/").filter((part) => part !== "" && part !== ".");
  return text.startsWith("/") ? ["/", ...parts] : parts;
}

/** Whether `parts` lies strictly below `prefix`. */
function isBelow(parts, prefix) {
  return parts.length > prefix.length && prefix.every((part, i) => parts[i] === part);
}

/** Reads an own property, ignoring anything inherited. */
function own(data, key) {
  return Object.hasOwn(data, key) ? data[key] : undefined;
}

/** Mirrors Kiro Crew, which reads `always` as true when its trimmed, lowercased text is "true". */
function isTrue(value) {
  return value === true || (typeof value === "string" && value.trim().toLowerCase() === "true");
}

/** Extracts and strictly parses the frontmatter block; returns `{ data }` or `{ error }`. */
function parseFrontmatter(content) {
  if (typeof content !== "string") return { error: "cannot read file" };
  const lines = content.split("\n").map((line) => (line.endsWith("\r") ? line.slice(0, -1) : line));
  if (lines[0] !== "---") return { error: "frontmatter must open with a --- line on line 1" };
  const close = lines.indexOf("---", 1);
  if (close === -1) return { error: "frontmatter has no closing --- line" };
  const doc = parseDocument(lines.slice(1, close).join("\n"), { strict: true, uniqueKeys: true });
  if (doc.errors.length > 0) {
    return { error: `invalid YAML: ${doc.errors[0].message.split("\n")[0]}` };
  }
  let data;
  try {
    data = doc.toJS();
  } catch (err) {
    return { error: `invalid YAML: ${String(err?.message ?? err).split("\n")[0]}` };
  }
  if (Object.prototype.toString.call(data) !== "[object Object]") {
    return { error: "frontmatter is not a key/value mapping" };
  }
  return { data };
}

/**
 * Checks skill files against rules F1 to F8. A file that fails F1 gets no other failure and takes no part in F5.
 * @param {Array<{ path: string, content: string }>} files Paths relative to the report root, "/" separated.
 * @param {string[]} buckets Path prefixes treated as Promoted_Buckets.
 * @returns {Array<{ path: string, rule: string, message: string }>} Failures sorted by path then rule.
 */
export function checkSkills(files, buckets) {
  const roots = [];
  const rootKeys = new Set();
  for (const bucket of buckets) {
    const parts = segments(bucket);
    const key = parts.join("\0");
    if (parts.length === 0 || rootKeys.has(key)) continue;
    rootKeys.add(key);
    roots.push({ bucket: String(bucket).replace(/\/+$/, ""), parts });
  }
  const failures = [];
  const pathsByName = new Map();

  for (const file of files) {
    const parts = segments(file.path);
    if (parts.includes("node_modules")) continue;
    const add = (rule, message) => failures.push({ path: file.path, rule, message });

    const parsed = parseFrontmatter(file.content);
    if (parsed.error) {
      add("F1", parsed.error);
      continue;
    }
    const data = parsed.data;

    for (const key of ["name", "description"]) {
      const value = own(data, key);
      if (typeof value !== "string" || value.trim() === "") {
        add("F2", `\`${key}\` must be a string with at least one non-whitespace character`);
      }
    }

    const unknown = Object.keys(data).filter((key) => !ALLOWED_KEYS.has(key));
    if (unknown.length > 0) {
      add("F3", `keys outside the Kiro Crew frontmatter set: ${unknown.join(", ")}`);
    }

    const folder = parts.length >= 2 ? parts[parts.length - 2] : "";
    const name = own(data, "name");
    if (typeof name === "string" && name !== folder) {
      add("F4", `name "${name}" does not match folder "${folder}"`);
    }

    const root = roots
      .filter(({ parts: prefix }) => isBelow(parts, prefix))
      .sort((a, b) => b.parts.length - a.parts.length)[0];
    if (root) {
      const rest = parts.slice(root.parts.length);
      if (rest.length === 2 && rest[1] === SKILL_FILE) {
        if (!pathsByName.has(rest[0])) pathsByName.set(rest[0], new Set());
        pathsByName.get(rest[0]).add(file.path);
      } else {
        add("F6", `SKILL.md must be at ${root.bucket}/<folder>/SKILL.md`);
      }
    }

    const description = own(data, "description");
    const text = typeof description === "string" ? description : "";
    const hasTriggers = Object.hasOwn(data, "triggers");
    if (text.startsWith(USER_INVOKED_MARKER)) {
      const reasons = [];
      if (hasTriggers) reasons.push("has a `triggers` key");
      if (isTrue(own(data, "always"))) reasons.push("sets `always` to true");
      if (reasons.length > 0) add("F7", `user-invoked skill ${reasons.join(" and ")}`);
    } else if (hasTriggers) {
      const problems = triggerProblems(data.triggers, text);
      if (problems.length > 0) add("F8", problems.join("; "));
    } else if (useWhenClause(text) !== null) {
      add("F8", "description has a Use when clause but no `triggers` key");
    }
  }

  for (const [name, paths] of pathsByName) {
    if (paths.size < 2) continue;
    const sorted = [...paths].sort();
    failures.push({
      path: sorted[0],
      rule: "F5",
      message: `skill name "${name}" is shared by ${sorted.join(", ")}`,
    });
  }

  return failures.sort((a, b) =>
    a.path < b.path ? -1 : a.path > b.path ? 1 : a.rule < b.rule ? -1 : a.rule > b.rule ? 1 : 0,
  );
}

/**
 * Returns the text from the first whole-word, case-insensitive "Use when" up to the first "." followed by whitespace or the end.
 * @returns {string | null} The clause without that period and trailing whitespace, or null when absent.
 */
export function useWhenClause(description) {
  if (typeof description !== "string") return null;
  const start = description.search(USE_WHEN);
  if (start === -1) return null;
  const tail = description.slice(start);
  const end = tail.search(CLAUSE_END);
  return (end === -1 ? tail : tail.slice(0, end)).trimEnd();
}

/**
 * Validates a `triggers` value against a description. The clause containment check applies only when the description has a Use when clause.
 * @returns {string[]} One problem string per violation, empty when the value is valid.
 */
export function triggerProblems(triggers, description) {
  if (typeof triggers !== "string") return ["`triggers` must be a string"];
  const problems = [];
  const entries = triggers.split(",").map((entry) => entry.trim());
  if (entries.length > MAX_TRIGGERS) {
    problems.push(`\`triggers\` has ${entries.length} entries; at most ${MAX_TRIGGERS} are allowed`);
  }
  const clause = useWhenClause(description);
  const lowerClause = clause === null ? null : clause.toLowerCase();
  const seen = new Set();
  entries.forEach((entry, i) => {
    if (entry === "") {
      problems.push(`\`triggers\` entry ${i + 1} is empty`);
      return;
    }
    if ([...entry].length > MAX_TRIGGER_CHARS) {
      problems.push(`\`triggers\` entry "${entry}" is longer than ${MAX_TRIGGER_CHARS} characters`);
    }
    if (entry.startsWith("!") || entry.startsWith("=")) {
      problems.push(`\`triggers\` entry "${entry}" starts with "${entry[0]}"`);
    }
    const lower = entry.toLowerCase();
    if (seen.has(lower)) {
      problems.push(`\`triggers\` entry "${entry}" repeats an earlier entry ignoring case`);
    }
    seen.add(lower);
    if (lowerClause !== null && !lowerClause.includes(lower)) {
      problems.push(`\`triggers\` entry "${entry}" is not in the Use when clause`);
    }
  });
  return problems;
}

/**
 * Simulates Kiro Crew discovery under one root over a list of file paths.
 * @returns {string[]} Sorted skill names, each a directory path relative to `root` ("." for the root itself).
 */
export function simulateDiscovery(paths, root) {
  const rootParts = segments(root ?? "");
  const names = new Set();
  for (const path of paths) {
    const parts = segments(path);
    if (!isBelow(parts, rootParts)) continue;
    const rel = parts.slice(rootParts.length);
    if (rel[rel.length - 1] !== SKILL_FILE) continue;
    const dirs = rel.slice(0, -1);
    if (dirs.some((dir) => dir.startsWith(".") || VENDORED_DIRS.has(dir))) continue;
    names.add(dirs.length > 0 ? dirs.join("/") : ".");
  }
  return [...names].sort();
}
