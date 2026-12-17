import { mkdirSync, rmSync, cpSync, writeFileSync, copyFileSync, existsSync, appendFileSync, readFileSync } from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "dist-edgeone");

// 1. 构建前端（生产模式；EdgeOne 的 Express 函数挂载在 /express，API 请求统一走 /express/api）
execFileSync("npm", ["run", "build"], {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: { ...process.env, VITE_API_BASE: process.env.EDGEONE_API_BASE || "/express" },
});

// 2. 组装 EdgeOne Pages 部署目录：静态前端 + 单文件 Express 函数
if (existsSync(OUT)) rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
cpSync(path.join(ROOT, "apps", "web", "dist"), OUT, { recursive: true });

const fnDir = path.join(OUT, "cloud-functions", "express");
mkdirSync(fnDir, { recursive: true });
const entry = path.join(fnDir, "[[default]].js");

// 3. 用 esbuild 将 Express 应用 + 种子数据 + sql.js 内联打包成单文件函数
const esbuildBin = path.join(ROOT, "node_modules", "esbuild", "bin", "esbuild");
execFileSync(
  process.execPath,
  [
    esbuildBin,
    path.join(ROOT, "scripts", "edgeone-entry.js"),
    "--bundle",
    "--platform=node",
    "--format=esm",
    "--target=node20",
    "--external:express",
    "--outfile=" + entry,
    "--log-level=warning",
  ],
  { stdio: "inherit" },
);

// EdgeOne 构建器通过 AST 分析识别「export default app」形式的 Express 入口（标识符名必须为 app）；
// esbuild 会把默认导出重写为 export { xxx as default }，这里改写回 export default app。
let bundleCode = readFileSync(entry, "utf8");
bundleCode = bundleCode.replace(
  /export\s*\{\s*edgeone_entry_default as default\s*\};?\s*$/,
  "const app = edgeone_entry_default;\nexport default app;\n",
);
if (!bundleCode.includes("export default app")) {
  bundleCode += "\nconst app = edgeone_entry_default;\nexport default app;\n";
}
writeFileSync(entry, bundleCode);

writeFileSync(
  path.join(OUT, "package.json"),
  JSON.stringify(
    {
      name: "campus-teammate-edgeone",
      private: true,
      type: "module",
      dependencies: {
        express: "^5.3.0",
      },
    },
    null,
    2,
  ),
);

console.log("EdgeOne deploy directory ready:", OUT);
