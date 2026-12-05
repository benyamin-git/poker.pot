import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ACCENTS, type Accent, THEMES, type Theme } from "../src/client/theme";

export const ROLES = [
  "primary",
  "on-primary",
  "primary-container",
  "on-primary-container",
  "surface-tint",
  "inverse-primary",
  "secondary",
  "on-secondary",
  "secondary-container",
  "on-secondary-container",
  "tertiary",
  "on-tertiary",
  "tertiary-container",
  "on-tertiary-container",
  "background",
  "on-surface",
  "on-surface-variant",
  "outline",
  "outline-variant",
  "outline-soft",
  "surface-container-lowest",
  "surface-container-low",
  "surface-container",
  "surface-container-high",
  "surface-container-highest",
  "primary-surface",
  "primary-line",
  "profit",
  "loss",
  "warning",
] as const;

export type Role = (typeof ROLES)[number];
export type Palette = Record<Role, string>;

type PrimaryRoles =
  | "primary"
  | "on-primary"
  | "primary-container"
  | "on-primary-container"
  | "surface-tint"
  | "inverse-primary";

type SecondaryRoles =
  | "secondary"
  | "on-secondary"
  | "secondary-container"
  | "on-secondary-container";

type TertiaryRoles = "tertiary" | "on-tertiary" | "tertiary-container" | "on-tertiary-container";

type FeatureRoles = "primary-surface" | "primary-line";

interface Seed {
  hue: number;
  chroma: number;
}

const SEEDS: Record<Accent, Seed> = {
  blue: { hue: 255, chroma: 0.21 },
  teal: { hue: 195, chroma: 0.16 },
  green: { hue: 145, chroma: 0.19 },
  orange: { hue: 45, chroma: 0.21 },
  rose: { hue: 15, chroma: 0.21 },
  violet: { hue: 300, chroma: 0.2 },
};

interface NeutralSet {
  background: string;
  onSurface: string;
  outline: string;
  outlineVariant: string;
  outlineSoft: string;
  surfaces: readonly [string, string, string, string, string];
}

const NEUTRALS: Record<Theme, NeutralSet> = {
  light: {
    background: "#fffbfe",
    onSurface: "#1c1b1f",
    outline: "#79747e",
    outlineVariant: "#cac4d0",
    outlineSoft: "#ece6ea",
    surfaces: ["#ffffff", "#f8f4f6", "#f2ecef", "#ece5e9", "#e6e0e9"],
  },
  dark: {
    background: "#141318",
    onSurface: "#e6e1e5",
    outline: "#938f99",
    outlineVariant: "#35333b",
    outlineSoft: "#242229",
    surfaces: ["#17161b", "#1a191e", "#1d1c21", "#211f25", "#242228"],
  },
  oled: {
    background: "#000000",
    onSurface: "#e8e6ea",
    outline: "#6f6a74",
    outlineVariant: "#232328",
    outlineSoft: "#17171a",
    surfaces: ["#060608", "#0a0a0b", "#0e0e10", "#121214", "#161618"],
  },
};

const STATUS: Record<Theme, Record<"profit" | "loss" | "warning", string>> = {
  light: { profit: "#146c2e", loss: "#b3261e", warning: "#7a5900" },
  dark: { profit: "#6dd58c", loss: "#f2b8b5", warning: "#ffdf9e" },
  oled: { profit: "#6dd58c", loss: "#ffb4ab", warning: "#ffdf9e" },
};

const SHARED_VARIABLES: Record<string, string> = {
  "--radius-sm": "6px",
  "--radius-md": "8px",
  "--radius-lg": "12px",
  "--radius-xl": "16px",
  "--radius-full": "999px",
  "--space-1": "4px",
  "--space-2": "8px",
  "--space-3": "12px",
  "--space-4": "16px",
  "--space-5": "24px",
  "--space-6": "32px",
  "--font-sans":
    '"JetBrains Mono", "Vazirmatn", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  "--font-fa": '"Vazirmatn", "JetBrains Mono", Tahoma, sans-serif',
  "--text-xs": "12px",
  "--text-sm": "14px",
  "--text-base": "16px",
  "--text-lg": "20px",
  "--text-xl": "24px",
  "--text-2xl": "32px",
  "--text-xs-line": "16px",
  "--text-sm-line": "20px",
  "--text-base-line": "24px",
  "--text-lg-line": "26px",
  "--text-xl-line": "30px",
  "--text-2xl-line": "38px",
  "--tracking-label": "0.14em",
  "--tracking-title": "-0.01em",
  "--tracking-heading": "-0.02em",
  "--control-h": "48px",
  "--control-h-compact": "40px",
  "--icon-btn": "40px",
  "--topbar-h": "48px",
  "--topbar-h-desktop": "64px",
  "--tabbar-h": "48px",
  "--gutter": "16px",
  "--gutter-desktop": "24px",
  "--app-max": "480px",
  "--app-max-desktop": "560px",
  "--app-half": "240px",
  "--app-half-desktop": "280px",
  "--row-h": "56px",
  "--row-h-2": "64px",
  "--table-row-h": "36px",
  "--scrim": "rgb(0 0 0 / 0.55)",
};

interface Oklch {
  l: number;
  c: number;
  h: number;
}

function srgbToLinear(channel: number): number {
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function linearToSrgb(channel: number): number {
  return channel <= 0.0031308 ? 12.92 * channel : 1.055 * channel ** (1 / 2.4) - 0.055;
}

function hexToRgb(hex: string): [number, number, number] {
  return [
    Number.parseInt(hex.slice(1, 3), 16) / 255,
    Number.parseInt(hex.slice(3, 5), 16) / 255,
    Number.parseInt(hex.slice(5, 7), 16) / 255,
  ];
}

function oklchToLinearSrgb(l: number, c: number, hue: number): [number, number, number] {
  const radians = (hue * Math.PI) / 180;
  const a = c * Math.cos(radians);
  const b = c * Math.sin(radians);
  const lPrime = l + 0.3963377774 * a + 0.2158037573 * b;
  const mPrime = l - 0.1055613458 * a - 0.0638541728 * b;
  const sPrime = l - 0.0894841775 * a - 1.291485548 * b;
  const l3 = lPrime ** 3;
  const m3 = mPrime ** 3;
  const s3 = sPrime ** 3;
  return [
    4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3,
    -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3,
    -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3,
  ];
}

export function oklchToHex(l: number, c: number, hue: number): string {
  let chroma = c;
  let rgb = oklchToLinearSrgb(l, chroma, hue);
  while (rgb.some((channel) => channel < 0 || channel > 1)) {
    chroma /= 2;
    rgb = oklchToLinearSrgb(l, chroma, hue);
  }
  return `#${rgb
    .map((channel) =>
      Math.round(linearToSrgb(channel) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

function hexToOklch(hex: string): Oklch {
  const [red, green, blue] = hexToRgb(hex);
  const r = srgbToLinear(red);
  const g = srgbToLinear(green);
  const b = srgbToLinear(blue);
  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;
  const lPrime = Math.cbrt(l);
  const mPrime = Math.cbrt(m);
  const sPrime = Math.cbrt(s);
  const lightness = 0.2104542553 * lPrime + 0.793617785 * mPrime - 0.0040720468 * sPrime;
  const a = 1.9779984951 * lPrime - 2.428592205 * mPrime + 0.4505937099 * sPrime;
  const bAxis = 0.0259040371 * lPrime + 0.7827717662 * mPrime - 0.808675766 * sPrime;
  const hue = ((Math.atan2(bAxis, a) * 180) / Math.PI + 360) % 360;
  return { l: lightness, c: Math.hypot(a, bAxis), h: hue };
}

function relativeLuminance(hex: string): number {
  const [red, green, blue] = hexToRgb(hex);
  return 0.2126 * srgbToLinear(red) + 0.7152 * srgbToLinear(green) + 0.0722 * srgbToLinear(blue);
}

export function contrastRatio(a: string, b: string): number {
  const first = relativeLuminance(a);
  const second = relativeLuminance(b);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

function primaryFamily(theme: Theme, seed: Seed): Record<PrimaryRoles, string> {
  if (theme === "light") {
    return {
      primary: oklchToHex(0.4955, seed.chroma, seed.hue),
      "on-primary": oklchToHex(1, 0, seed.hue),
      "primary-container": oklchToHex(0.918, seed.chroma * 0.36, seed.hue),
      "on-primary-container": oklchToHex(0.24, seed.chroma * 1.05, seed.hue),
      "surface-tint": oklchToHex(0.4955, seed.chroma, seed.hue),
      "inverse-primary": oklchToHex(0.835, seed.chroma * 0.72, seed.hue),
    };
  }
  return {
    primary: oklchToHex(0.74, seed.chroma, seed.hue),
    "on-primary": oklchToHex(0.325, seed.chroma * 1.04, seed.hue),
    "primary-container": oklchToHex(0.41, seed.chroma * 1.02, seed.hue),
    "on-primary-container": oklchToHex(0.918, seed.chroma * 0.36, seed.hue),
    "surface-tint": oklchToHex(0.74, seed.chroma, seed.hue),
    "inverse-primary": oklchToHex(0.4955, seed.chroma, seed.hue),
  };
}

function secondaryFamily(theme: Theme, seed: Seed): Record<SecondaryRoles, string> {
  const base = seed.chroma * 0.28;
  if (theme === "light") {
    return {
      secondary: oklchToHex(0.4859, base, seed.hue),
      "on-secondary": oklchToHex(1, 0, seed.hue),
      "secondary-container": oklchToHex(0.9163, base * 1.02, seed.hue),
      "on-secondary-container": oklchToHex(0.2272, base * 0.97, seed.hue),
    };
  }
  return {
    secondary: oklchToHex(0.8303, base * 1.04, seed.hue),
    "on-secondary": oklchToHex(0.3124, base * 1.01, seed.hue),
    "secondary-container": oklchToHex(0.4005, base * 0.95, seed.hue),
    "on-secondary-container": oklchToHex(0.9163, base * 1.02, seed.hue),
  };
}

function tertiaryFamily(theme: Theme, seed: Seed): Record<TertiaryRoles, string> {
  const base = seed.chroma * 0.46;
  const hue = seed.hue + 60;
  if (theme === "light") {
    return {
      tertiary: oklchToHex(0.4904, base, hue),
      "on-tertiary": oklchToHex(1, 0, hue),
      "tertiary-container": oklchToHex(0.9184, base * 0.76, hue),
      "on-tertiary-container": oklchToHex(0.2323, base * 0.9, hue),
    };
  }
  return {
    tertiary: oklchToHex(0.8367, base * 1.1, hue),
    "on-tertiary": oklchToHex(0.3171, base * 0.94, hue),
    "tertiary-container": oklchToHex(0.4044, base * 0.98, hue),
    "on-tertiary-container": oklchToHex(0.9184, base * 0.76, hue),
  };
}

function maxInGamutChroma(l: number, hue: number): number {
  let low = 0;
  let high = 0.4;
  for (let index = 0; index < 30; index += 1) {
    const chroma = (low + high) / 2;
    const rgb = oklchToLinearSrgb(l, chroma, hue);
    if (rgb.every((channel) => channel >= 0 && channel <= 1)) {
      low = chroma;
    } else {
      high = chroma;
    }
  }
  return low;
}

function featureFamily(theme: Theme, seed: Seed): Record<FeatureRoles, string> {
  const levels: Record<Theme, { surface: number; line: number }> = {
    light: { surface: 0.965, line: 0.82 },
    dark: { surface: 0.23, line: 0.36 },
    oled: { surface: 0.172, line: 0.335 },
  };
  const { surface, line } = levels[theme];
  const surfaceChroma = Math.min(seed.chroma * 0.1, maxInGamutChroma(surface, seed.hue) * 0.999);
  return {
    "primary-surface": oklchToHex(surface, surfaceChroma, seed.hue),
    "primary-line": oklchToHex(line, seed.chroma * 0.23, seed.hue),
  };
}

function minimumContrast(hex: string, references: readonly string[]): number {
  let minimum = Number.POSITIVE_INFINITY;
  for (const reference of references) {
    minimum = Math.min(minimum, contrastRatio(hex, reference));
  }
  return minimum;
}

function accessibleOnSurfaceVariant(theme: Theme, neutrals: NeutralSet): string {
  const outline = hexToOklch(neutrals.outline);
  const references = [neutrals.background, ...neutrals.surfaces];
  const step = theme === "light" ? -0.005 : 0.005;
  for (let index = 0; index < 200; index += 1) {
    const lightness = outline.l + step * index;
    if (lightness < 0 || lightness > 1) {
      break;
    }
    const candidate = oklchToHex(lightness, outline.c, outline.h);
    if (minimumContrast(candidate, references) >= 4.5) {
      return candidate;
    }
  }
  throw new Error(`no accessible on-surface-variant for ${theme}`);
}

export function buildPalette(theme: Theme, accent: Accent): Palette {
  const seed = SEEDS[accent];
  const neutrals = NEUTRALS[theme];
  return {
    ...primaryFamily(theme, seed),
    ...secondaryFamily(theme, seed),
    ...tertiaryFamily(theme, seed),
    background: neutrals.background,
    "on-surface": neutrals.onSurface,
    "on-surface-variant": accessibleOnSurfaceVariant(theme, neutrals),
    outline: neutrals.outline,
    "outline-variant": neutrals.outlineVariant,
    "outline-soft": neutrals.outlineSoft,
    "surface-container-lowest": neutrals.surfaces[0],
    "surface-container-low": neutrals.surfaces[1],
    "surface-container": neutrals.surfaces[2],
    "surface-container-high": neutrals.surfaces[3],
    "surface-container-highest": neutrals.surfaces[4],
    ...featureFamily(theme, seed),
    ...STATUS[theme],
  };
}

function roleLines(palette: Palette, indent: string, scheme: "light" | "dark"): string[] {
  return [
    ...ROLES.map((role) => `${indent}--${role}: ${palette[role]};`),
    `${indent}color-scheme: ${scheme};`,
  ];
}

function swatchSection(): string {
  const lines: string[] = [];
  for (const accent of ACCENTS) {
    lines.push(
      `[data-accent="${accent}"] {`,
      `  --swatch-light: ${buildPalette("light", accent).primary};`,
      `  --swatch-dark: ${buildPalette("dark", accent).primary};`,
      "}",
    );
  }
  return lines.join("\n");
}

export function generateTokensCss(): string {
  const sections: string[] = [];
  sections.push("/* Generated by `bun run theme` — do not edit by hand. */");
  sections.push(
    [
      ":root {",
      ...Object.entries(SHARED_VARIABLES).map(([name, value]) => `  ${name}: ${value};`),
      "}",
    ].join("\n"),
  );
  sections.push(
    [":root {", ...roleLines(buildPalette("light", "blue"), "  ", "light"), "}"].join("\n"),
  );
  sections.push(
    [
      "@media (prefers-color-scheme: dark) {",
      "  :root:not([data-theme]) {",
      ...roleLines(buildPalette("dark", "blue"), "    ", "dark"),
      "  }",
      "}",
    ].join("\n"),
  );
  for (const theme of THEMES) {
    for (const accent of ACCENTS) {
      sections.push(
        [
          `:root[data-theme="${theme}"][data-accent="${accent}"] {`,
          ...roleLines(buildPalette(theme, accent), "  ", theme === "light" ? "light" : "dark"),
          "}",
        ].join("\n"),
      );
    }
  }
  sections.push(swatchSection());
  return `${sections.join("\n\n")}\n`;
}

if (import.meta.main) {
  mkdirSync(fileURLToPath(new URL("../src/client/styles", import.meta.url)), { recursive: true });
  writeFileSync(new URL("../src/client/styles/tokens.css", import.meta.url), generateTokensCss());
}
