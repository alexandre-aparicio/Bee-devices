import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const pkg = JSON.parse(await readFile(resolve(root, "package.json"), "utf8"));
const version = String(pkg.version || "0.0.0");
const rawBuild = process.env.GITHUB_RUN_NUMBER || process.env.BUILD_NUMBER || "1";
const buildNumber = Number.parseInt(rawBuild, 10);
if (!Number.isSafeInteger(buildNumber) || buildNumber < 1) throw new Error("Invalid Android build number: " + rawBuild);
const gradlePath = resolve(root, "android/app/build.gradle");
let gradle;
try { gradle = await readFile(gradlePath, "utf8"); }
catch { throw new Error("Android project is missing. Run npm run android:add first."); }
if (!/versionCode\s+\d+/.test(gradle) || !/versionName\s+[\'"][^\'"]+[\'"]/.test(gradle)) {
  throw new Error("Could not locate versionCode/versionName in android/app/build.gradle.");
}
gradle = gradle.replace(/versionCode\s+\d+/, "versionCode " + buildNumber);
gradle = gradle.replace(/versionName\s+[\'"][^\'"]+[\'"]/, "versionName \"" + version + "\"");
await writeFile(gradlePath, gradle, "utf8");
console.log("Android versionName=" + version + ", versionCode=" + buildNumber);
