import { readdir, readFile, writeFile } from "node:fs/promises";

const build = (await readFile(".next/BUILD_ID", "utf8")).trim();
const root = ".next/static";
const files = await readdir(root, { recursive: true, withFileTypes: true });
const publicAssets = files
  .filter((entry) => entry.isFile() && /\.(js|css|woff2?|ttf)$/.test(entry.name))
  .map((entry) => (entry.parentPath + "/" + entry.name).replaceAll("\\", "/").replace(/^\.next\//, "/_next/"))
  .sort();
await writeFile("public/offline-assets.js", "self.MORPHKIT_OFFLINE = " + JSON.stringify({ build, publicAssets }) + ";\n");
