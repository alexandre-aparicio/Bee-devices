import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const pkg = JSON.parse(await readFile(resolve(root, "package.json"), "utf8"));
const version = String(pkg.version || "0.0.0");
const build = String(process.env.GITHUB_RUN_NUMBER || process.env.BUILD_NUMBER || "local");
const source = [
  "// Generated automatically by scripts/write-build-info.mjs. Do not edit.",
  "export const APP_VERSION = " + JSON.stringify(version) + ";",
  "export const APP_BUILD = " + JSON.stringify(build) + ";"
].join("\n") + "\n";
await writeFile(resolve(root, "src/app/build-info.ts"), source, "utf8");
console.log("Bee Devices v" + version + " · build " + build);
