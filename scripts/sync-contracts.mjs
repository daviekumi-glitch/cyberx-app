#!/usr/bin/env node
/**
 * Copies the authoritative API contract into the places that cannot import it
 * directly (Supabase edge runtime and the separate admin repository).
 *
 *   node scripts/sync-contracts.mjs            write generated copies
 *   node scripts/sync-contracts.mjs --check    fail if a copy has drifted
 *   node scripts/sync-contracts.mjs --admin-dir ../cyberx-admin
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const check = args.includes("--check");
const adminIndex = args.indexOf("--admin-dir");
const adminDir = adminIndex >= 0 ? resolve(args[adminIndex + 1]) : null;

const banner = `// GENERATED FILE — do not edit by hand.
// Source of truth: cyberx-app/packages/api-contracts/src/index.ts
// Regenerate with: node scripts/sync-contracts.mjs
`;

const source = await readFile(resolve(root, "packages/api-contracts/src/index.ts"), "utf8");

const targets = [
  {
    path: resolve(root, "supabase/functions/_shared/contracts.ts"),
    content: `${banner}${source.replace('from "zod"', 'from "npm:zod@3.25.76"')}`,
  },
];

if (adminDir) {
  targets.push({
    path: resolve(adminDir, "lib/contracts/index.ts"),
    content: `${banner}// Consumed by the CyberX admin application.\n${source}`,
  });
}

let drifted = false;
for (const target of targets) {
  if (check) {
    let current = "";
    try {
      current = await readFile(target.path, "utf8");
    } catch {
      current = "";
    }
    if (current !== target.content) {
      console.error(`drift: ${target.path}`);
      drifted = true;
    }
    continue;
  }

  await mkdir(dirname(target.path), { recursive: true });
  await writeFile(target.path, target.content);
  console.log(`wrote ${target.path}`);
}

if (check && drifted) {
  console.error("Contract copies are out of date. Run: node scripts/sync-contracts.mjs");
  process.exit(1);
}
if (check) console.log("contracts in sync");
