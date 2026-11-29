import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const pkg = JSON.parse(await readFile(resolve(root, "package.json"), "utf8"));
const version = String(pkg.version || "0.0.0");
const androidVersionCode = Math.floor(Date.now() / 60000);
if (!Number.isSafeInteger(androidVersionCode) || androidVersionCode < 1 || androidVersionCode > 2100000000) throw new Error("Generated Android versionCode is outside the supported range.");
const gradlePath = resolve(root, "android/app/build.gradle");
let gradle;
try { gradle = await readFile(gradlePath, "utf8"); }
catch { throw new Error("Android project is missing. Run npm run android:add first."); }
if (!/versionCode\s+\d+/.test(gradle) || !/versionName\s+[\'"][^\'"]+[\'"]/.test(gradle)) {
  throw new Error("Could not locate versionCode/versionName in android/app/build.gradle.");
}
gradle = gradle.replace(/versionCode\s+\d+/, "versionCode " + androidVersionCode);
gradle = gradle.replace(/versionName\s+[\'"][^\'"]+[\'"]/, "versionName \"" + version + "\"");
await writeFile(gradlePath, gradle, "utf8");
console.log("Android versionName=" + version + ", versionCode=" + androidVersionCode);
