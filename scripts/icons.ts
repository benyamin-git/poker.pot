import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const BACKGROUND = "#000000";

interface Target {
  file: string;
  size: number;
  square?: boolean;
}

const TARGETS: Target[] = [
  { file: "icon-192.png", size: 192 },
  { file: "icon-512.png", size: 512 },
  { file: "maskable-512.png", size: 512, square: true },
  { file: "apple-touch-icon-180.png", size: 180, square: true },
  { file: "icon-1024.png", size: 1024 },
];

function html(svg: string, target: Target): string {
  const background = target.square ? BACKGROUND : "transparent";
  return `<!doctype html><html><head><style>
html,body{margin:0;padding:0;background:${background}}
body{width:${target.size}px;height:${target.size}px;display:flex;align-items:center;justify-content:center;overflow:hidden}
svg{display:block;width:${target.size}px;height:${target.size}px}
</style></head><body>${svg}</body></html>`;
}

async function main(): Promise<void> {
  const root = process.cwd();
  const svg = await readFile(path.join(root, "public", "poker-chip-logo.svg"), "utf8");
  const outDir = path.join(root, "public", "icons");
  await mkdir(outDir, { recursive: true });

  const browser = await chromium.launch();
  try {
    for (const target of TARGETS) {
      const page = await browser.newPage({
        viewport: { width: target.size, height: target.size },
        deviceScaleFactor: 1,
      });
      await page.setContent(html(svg, target));
      await page.screenshot({
        path: path.join(outDir, target.file),
        omitBackground: !target.square,
      });
      await page.close();
      console.log(`icons: wrote ${target.file} (${target.size}px)`);
    }
  } finally {
    await browser.close();
  }
}

await main();
