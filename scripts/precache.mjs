import { readdir, writeFile } from "node:fs/promises";
import path from "node:path";

const outDir = path.resolve(import.meta.dirname, "..", "out");

try {
  await readdir(outDir);
} catch {
  console.log("no static export in out/, skipping precache");
  process.exit(0);
}

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else files.push(full);
  }
  return files;
}

const files = await walk(outDir);
const urls = new Set();
for (const file of files) {
  const rel = path.relative(outDir, file).split(path.sep).join("/");
  if (rel === "precache.json") continue;
  urls.add("/" + rel);
  if (rel === "index.html") urls.add("/");
  else if (rel.endsWith(".html")) {
    const clean = rel.slice(0, -".html".length);
    urls.add("/" + clean);
  }
}

const list = [...urls].sort();
await writeFile(path.join(outDir, "precache.json"), JSON.stringify(list));
console.log(`precached ${list.length} urls`);
