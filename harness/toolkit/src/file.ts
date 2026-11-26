/**
 * `file delete PATH`: deletes one file inside the project root. Frameworks
 * whose edit tools cannot delete files grant it per write path (RFC 0004 D14),
 * so the path is checked strictly: exactly one argument, spelled in normal
 * form (no `..`, `.` or `//` segments) and starting with `<root>/`, so that a
 * permission pattern like `just file-delete work/annotations/*` covers exactly
 * the files below that directory. Directories are never deleted.
 */
import { lstatSync, openSync, readFileSync, readSync, closeSync, readdirSync, realpathSync, unlinkSync } from "node:fs";
import { posix, resolve } from "node:path";
import { report, UsageError } from "./core/diagnostics.ts";
import type { Args, Command } from "./core/project.ts";

function remove({ paths, positionals }: Args) {
  if (positionals.length !== 1) throw new UsageError("file delete: exactly one PATH");
  const [file] = positionals;
  const segments = file.split("/");
  if (posix.normalize(file) !== file || segments.includes("..") || segments.includes(".") || file.endsWith("/")) {
    throw new UsageError(`file delete: ${file}: path must be in normal form`);
  }
  if (!file.startsWith(`${paths.root}/`)) throw new UsageError(`file delete: ${file}: not inside ${paths.root}/`);
  let stat;
  try {
    stat = lstatSync(file);
  } catch {
    return report("file", "delete", [{ id: "file.missing", file, severity: "error", message: "no such file" }]);
  }
  if (stat.isDirectory()) return report("file", "delete", [{ id: "file.directory", file, severity: "error", message: "is a directory; only files are deleted" }]);
  unlinkSync(file);
  return report("file", "delete", [{ id: "file.deleted", file, severity: "info", message: "deleted" }]);
}

/*
 * `file grep PATH PATTERN` and `file glob PATH PATTERN`: search below one path,
 * for frameworks whose own search tools cannot be limited to a path (opencode:
 * their permissions match the pattern). They are granted per read path
 * (`just file-grep work/*`), so PATH comes first and is checked like the delete
 * path: relative, normal form, no hidden segment, no symlink on the way. Hidden
 * entries and symlinks below it are skipped; the repository root is no PATH.
 */
const SNIPPET = 200; // characters of a matching line shown
const MAX_BYTES = 2 << 20; // larger files are skipped by grep

function searchPath(command: string, path: string): string {
  const bare = path.replace(/\/$/, "");
  const segments = bare.split("/");
  if (!bare || posix.isAbsolute(path) || posix.normalize(path) !== path || segments.some((x) => x === "." || x === ".." || x.startsWith("."))) {
    throw new UsageError(`${command}: ${path}: PATH must be relative, in normal form, without hidden segments`);
  }
  let real;
  try {
    real = realpathSync(bare);
  } catch {
    throw new UsageError(`${command}: ${path}: no such file or directory`);
  }
  if (real !== resolve(bare)) throw new UsageError(`${command}: ${path}: path through a symlink`);
  return bare;
}

/** Regular files below `path` (or `path` itself), sorted; hidden entries and symlinks skipped. */
function walk(path: string): string[] {
  if (lstatSync(path).isFile()) return [path];
  const out: string[] = [];
  for (const e of readdirSync(path, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (e.name.startsWith(".")) continue;
    const p = `${path}/${e.name}`;
    if (e.isDirectory()) out.push(...walk(p));
    else if (e.isFile()) out.push(p);
  }
  return out;
}

function isBinary(file: string): boolean {
  const fd = openSync(file, "r");
  try {
    const buf = Buffer.alloc(8000);
    return buf.subarray(0, readSync(fd, buf, 0, buf.length, 0)).includes(0);
  } finally {
    closeSync(fd);
  }
}

function limitOf(options: Record<string, string | undefined> = {}, fallback: number): number {
  const limit = Number(options.limit ?? fallback);
  if (!Number.isInteger(limit) || limit < 1) throw new UsageError(`--limit must be a positive integer, got ${options.limit}`);
  return limit;
}

function snippet(line: string, at: number): string {
  const s = line.replace(/\s+/g, " ").trim();
  if (s.length <= SNIPPET) return s;
  const start = Math.max(0, Math.min(at - SNIPPET / 3, s.length - SNIPPET));
  return `${start > 0 ? "…" : ""}${s.slice(start, start + SNIPPET)}${start + SNIPPET < s.length ? "…" : ""}`;
}

function grep({ positionals, options }: Args) {
  if (positionals.length !== 2) throw new UsageError("file grep: exactly PATH PATTERN");
  const path = searchPath("file grep", positionals[0]);
  // `/REGEX/i` = case-insensitive
  const [, body, flags] = /^\/(.*)\/(i?)$/s.exec(positionals[1]) ?? [, positionals[1], ""];
  let re: RegExp;
  try {
    re = new RegExp(body!, flags);
  } catch (e: any) {
    throw new UsageError(`file grep: invalid regular expression: ${e.message}`);
  }
  const limit = limitOf(options, 100);
  const lines: string[] = [];
  let matches = 0;
  let files = 0;
  for (const file of walk(path)) {
    if (lstatSync(file).size > MAX_BYTES || isBinary(file)) continue;
    let hit = false;
    readFileSync(file, "utf8").split("\n").forEach((line, i) => {
      const m = re.exec(line);
      if (!m) return;
      hit = true;
      if (++matches <= limit) lines.push(`${file}:${i + 1}: ${snippet(line, m.index)}`);
    });
    if (hit) files++;
  }
  const more = matches > limit ? `\n(${matches - limit} more matches not shown; narrow PATH or PATTERN, or raise --limit)` : "";
  const text = matches ? `${lines.join("\n")}${more}` : `no match in ${path}`;
  return { ...report("file", "grep", []), text, note: `${matches} matches in ${files} files` };
}

/** Glob as a RegExp on paths relative to the search path; without `/`, it matches the file name at any depth. */
export function globPattern(glob: string): RegExp {
  let re = "";
  let braces = 0;
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === "*" && glob[i + 1] === "*") {
      const slash = glob[i + 2] === "/";
      re += slash ? "(?:.*/)?" : ".*";
      i += slash ? 2 : 1;
    } else if (c === "*") re += "[^/]*";
    else if (c === "?") re += "[^/]";
    else if (c === "{") (braces++, (re += "(?:"));
    else if (c === "}" && braces) (braces--, (re += ")"));
    else if (c === "," && braces) re += "|";
    else re += c.replace(/[.+^$()|[\]\\]/g, "\\$&");
  }
  return new RegExp(glob.includes("/") ? `^${re}$` : `(?:^|/)${re}$`);
}

function glob({ positionals, options }: Args) {
  if (positionals.length !== 2) throw new UsageError("file glob: exactly PATH PATTERN");
  const path = searchPath("file glob", positionals[0]);
  const re = globPattern(positionals[1]);
  const limit = limitOf(options, 200);
  const found = walk(path).filter((f) => re.test(f === path ? posix.basename(f) : f.slice(path.length + 1)));
  const more = found.length > limit ? `\n(${found.length - limit} more files not shown; narrow PATH or PATTERN, or raise --limit)` : "";
  const text = found.length ? `${found.slice(0, limit).join("\n")}${more}` : `no file matches ${positionals[1]} in ${path}`;
  return { ...report("file", "glob", []), text, note: `${found.length} files` };
}

export const commands: Record<string, Command> = {
  "file delete": { usage: "file delete PATH", help: "delete one file inside the project root (for agents whose edit tools cannot delete)", writes: true, run: remove },
  "file grep": {
    usage: "file grep PATH PATTERN [--limit N]",
    help: "lines matching a JavaScript regular expression (`/REGEX/i`: ignoring case) in PATH, a file or directory (hidden entries skipped); --limit N matches (default 100)",
    options: ["limit"],
    run: grep,
  },
  "file glob": {
    usage: "file glob PATH PATTERN [--limit N]",
    help: "files below PATH matching a glob (`*`, `**`, `?`, `{a,b}`; without `/` it matches the file name at any depth); --limit N files (default 200)",
    options: ["limit"],
    run: glob,
  },
};
