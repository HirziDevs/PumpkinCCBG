import * as esbuild from "esbuild";
import { componentize } from "componentize-qjs";
import fs from "node:fs";
import { execFileSync } from "node:child_process";

const [entry = "src/plugin.ts", out = "build/pumpkinccbg.wasm", customWit] = process.argv.slice(2);
let witPath = customWit;

if (!witPath) {
  witPath = "build/wit";
  fs.rmSync(witPath, { recursive: true, force: true });
  fs.cpSync("node_modules/@pumpkinmc/pumpkin-api-ts/wit/v0.2", witPath, { recursive: true });
  fs.cpSync("wit-deps", `${witPath}/deps`, { recursive: true });
  const pluginWit = `${witPath}/plugin.wit`;
  const source = fs.readFileSync(pluginWit, "utf8");
  const patched = source.replace(
    "import attributes;",
    "import wasi:filesystem/preopens@0.3.0;\n    import attributes;",
  );
  if (source === patched) throw new Error("Could not add WASI filesystem preopens to plugin.wit");
  fs.writeFileSync(pluginWit, patched);
}

const bundle = await esbuild.build({
  entryPoints: [entry], bundle: true, write: false, format: "esm", target: "es2022",
  external: ["pumpkin:*", "wasi:*"], minify: true,
});
const { component } = await componentize({
  worldName: "plugin", witPath, jsSource: bundle.outputFiles[0].text,
  optSize: true, sync: false,
});
fs.mkdirSync("build", { recursive: true });
const raw = "build/raw.wasm";
fs.writeFileSync(raw, component);
execFileSync(process.env.WASM_TOOLS || "wasm-tools", ["compose", "-d", "wasi-stub.wasm", raw, "-o", out], { stdio: ["ignore", "ignore", "inherit"] });
fs.rmSync(raw);
console.log(`Built ${out}`);
