// Calcule les images des pièces et écrit src/images.ts.
// Demande three et playwright (non installés par défaut) : npm i --no-save three@0.188 playwright && node tools/scenes/render.mjs
import { buildSync } from "esbuild";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const js = buildSync({ entryPoints: ["tools/scenes/scene.js"], bundle: true, write: false, logLevel: "error" }).outputFiles[0].text;
const args = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const lamps = ["floor", "rattan", "pendant", "bedside"];
const lines = await Promise.all(
  lamps.map(async (lamp) => {
    const b = await chromium.launch({ args });
    const p = await b.newPage();
    p.setDefaultTimeout(0);
    p.on("pageerror", (e) => console.error(lamp, e.message));
    const go = async (view) => {
      await p.goto("about:blank");
      await p.goto(`about:blank#${view}-${lamp}`);
      await p.reload();
      await p.addScriptTag({ content: js });
      return p.evaluate(() => window.go());
    };
    const r = await go("strip");
    const o = await go("obj");
    Object.assign(r, { lamp: o.day, lit: o.light });
    await b.close();
    for (const [k, u] of Object.entries(r)) console.log(lamp, k, Math.round((u.length * 0.75) / 1024), "Ko");
    return `  ${lamp}: ${JSON.stringify(r)},`;
  }),
);
writeFileSync(
  "src/images.ts",
  `// Fichier produit par tools/scenes/render.mjs, à ne pas modifier à la main.
/** Pièce de jour, de nuit et lumière blanche seule ; puis la lampe sur fond transparent, et sa lumière. */
export type Scene = { day: string; night: string; light: string; lamp: string; lit: string };
export type Lamp = ${lamps.map((l) => `"${l}"`).join(" | ")};
export const SCENES: Record<Lamp, Scene> = {
${lines.join("\n")}
};
`,
);
