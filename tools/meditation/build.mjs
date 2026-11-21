import { appendFile, readFile } from "node:fs/promises";
import { build } from "esbuild";

const output = "../../meditation/app.js";

await build({
  entryPoints: ["src/main.tsx"],
  outfile: output,
  bundle: true,
  format: "esm",
  minify: true,
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
  legalComments: "linked",
});

const react = await readFile("node_modules/react/LICENSE", "utf8");
await appendFile(`${output}.LEGAL.txt`, `\nReact, React DOM and Scheduler\n\n${react}`);
