import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ROLES, buildPalette, contrastRatio, generateTokensCss } from "../scripts/theme";
import { ACCENTS, type Accent, THEMES, type Theme } from "../src/client/theme";

const HEX_COLOR = /^#[0-9a-f]{6}$/;

const DOCUMENTED_PRIMARIES: Record<Accent, { dark: string; light: string }> = {
  blue: { dark: "#7daeec", light: "#35639c" },
  teal: { dark: "#69bbba", light: "#127070" },
  green: { dark: "#4bc957", light: "#3c703f" },
  orange: { dark: "#e29572", light: "#924c2b" },
  rose: { dark: "#e58f95", light: "#94464e" },
  violet: { dark: "#b49ce1", light: "#7638c0" },
};

const DOCUMENTED_NEUTRALS: Record<
  Theme,
  {
    background: string;
    onSurface: string;
    outline: string;
    outlineVariant: string;
    outlineSoft: string;
    rungs: [string, string, string, string, string];
  }
> = {
  light: {
    background: "#fffbfe",
    onSurface: "#1c1b1f",
    outline: "#79747e",
    outlineVariant: "#cac4d0",
    outlineSoft: "#ece6ea",
    rungs: ["#ffffff", "#f8f4f6", "#f2ecef", "#ece5e9", "#e6e0e9"],
  },
  dark: {
    background: "#141318",
    onSurface: "#e6e1e5",
    outline: "#938f99",
    outlineVariant: "#35333b",
    outlineSoft: "#242229",
    rungs: ["#17161b", "#1a191e", "#1d1c21", "#211f25", "#242228"],
  },
  oled: {
    background: "#000000",
    onSurface: "#e8e6ea",
    outline: "#6f6a74",
    outlineVariant: "#232328",
    outlineSoft: "#17171a",
    rungs: ["#060608", "#0a0a0b", "#0e0e10", "#121214", "#161618"],
  },
};

const COMBINATIONS = THEMES.flatMap((theme) => ACCENTS.map((accent) => ({ theme, accent })));

const SURFACES = [
  "background",
  "surface-container-lowest",
  "surface-container-low",
  "surface-container",
  "surface-container-high",
  "surface-container-highest",
] as const;

const CONTRAST_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ...SURFACES.flatMap(
    (surface): ReadonlyArray<readonly [string, string]> => [
      ["on-surface", surface],
      ["on-surface-variant", surface],
      ["primary", surface],
      ["profit", surface],
      ["loss", surface],
      ["warning", surface],
    ],
  ),
  ["on-primary", "primary"],
  ["on-primary-container", "primary-container"],
  ["on-secondary", "secondary"],
  ["on-secondary-container", "secondary-container"],
  ["on-tertiary", "tertiary"],
  ["on-tertiary-container", "tertiary-container"],
];

function role(palette: Record<string, string>, name: string): string {
  const value = palette[name];
  if (!value) {
    throw new Error(`missing role ${name}`);
  }
  return value;
}

describe("buildPalette", () => {
  it("reproduces the documented primary colors", () => {
    for (const accent of ACCENTS) {
      const documented = DOCUMENTED_PRIMARIES[accent];
      expect(buildPalette("light", accent).primary, `light ${accent}`).toBe(documented.light);
      expect(buildPalette("dark", accent).primary, `dark ${accent}`).toBe(documented.dark);
      expect(buildPalette("oled", accent).primary, `oled ${accent}`).toBe(documented.dark);
    }
  });

  it("uses the documented fixed neutrals and five surface rungs", () => {
    for (const theme of THEMES) {
      const palette = buildPalette(theme, "blue");
      const neutrals = DOCUMENTED_NEUTRALS[theme];
      expect(palette.background, theme).toBe(neutrals.background);
      expect(palette["on-surface"], theme).toBe(neutrals.onSurface);
      expect(palette.outline, theme).toBe(neutrals.outline);
      expect(palette["outline-variant"], theme).toBe(neutrals.outlineVariant);
      expect(palette["outline-soft"], theme).toBe(neutrals.outlineSoft);
      expect(
        [
          palette["surface-container-lowest"],
          palette["surface-container-low"],
          palette["surface-container"],
          palette["surface-container-high"],
          palette["surface-container-highest"],
        ],
        theme,
      ).toEqual(neutrals.rungs);
    }
  });

  it("derives the blue accent feature panel", () => {
    const light = buildPalette("light", "blue");
    expect(light["primary-surface"]).toBe("#ecf4ff");
    expect(light["primary-line"]).toBe("#b0c6e4");
    const dark = buildPalette("dark", "blue");
    expect(dark["primary-surface"]).toBe("#161d27");
    expect(dark["primary-line"]).toBe("#2c3e56");
    const oled = buildPalette("oled", "blue");
    expect(oled["primary-surface"]).toBe("#0a1019");
    expect(oled["primary-line"]).toBe("#25384f");
  });

  it("defines exactly the documented roles for all 18 combinations", () => {
    for (const { theme, accent } of COMBINATIONS) {
      const palette = buildPalette(theme, accent);
      expect(Object.keys(palette).sort(), `${theme}/${accent}`).toEqual([...ROLES].sort());
      for (const name of ROLES) {
        expect(palette[name], `${theme}/${accent} ${name}`).toMatch(HEX_COLOR);
      }
    }
  });
});

describe("contrastRatio", () => {
  it("scores extremes at 21:1 and is symmetric", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#ffffff", "#000000")).toBeCloseTo(21, 5);
    expect(contrastRatio("#777777", "#777777")).toBeCloseTo(1, 5);
  });
});

describe("token stylesheet", () => {
  it("is byte-identical to fresh generator output", () => {
    const committed = readFileSync(
      new URL("../src/client/styles/tokens.css", import.meta.url),
      "utf8",
    );
    expect(committed).toBe(generateTokensCss());
  });

  it("emits a preview color for every accent swatch", () => {
    const css = generateTokensCss();
    for (const accent of ACCENTS) {
      expect(css, accent).toContain(
        `[data-accent="${accent}"] {\n  --swatch-light: ${DOCUMENTED_PRIMARIES[accent].light};`,
      );
      expect(css, accent).toContain(`--swatch-dark: ${DOCUMENTED_PRIMARIES[accent].dark};`);
    }
  });

  it("meets the body-text contrast floor in every combination", () => {
    for (const { theme, accent } of COMBINATIONS) {
      const palette = buildPalette(theme, accent);
      for (const [foreground, background] of CONTRAST_PAIRS) {
        const ratio = contrastRatio(role(palette, foreground), role(palette, background));
        expect(
          ratio,
          `${theme}/${accent} ${foreground} on ${background} = ${ratio.toFixed(2)}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("keeps the accent feature panel readable in every combination", () => {
    for (const { theme, accent } of COMBINATIONS) {
      const palette = buildPalette(theme, accent);
      const surface = role(palette, "primary-surface");
      const line = role(palette, "primary-line");
      const primary = contrastRatio(role(palette, "primary"), surface);
      const body = contrastRatio(role(palette, "on-surface"), surface);
      const edge = contrastRatio(line, surface);
      expect(body, `${theme}/${accent} body on primary-surface`).toBeGreaterThanOrEqual(13);
      expect(primary, `${theme}/${accent} primary on primary-surface`).toBeGreaterThanOrEqual(5.3);
      expect(edge, `${theme}/${accent} primary-line on primary-surface`).toBeGreaterThanOrEqual(
        1.5,
      );
      expect(edge, `${theme}/${accent} primary-line on primary-surface`).toBeLessThanOrEqual(1.65);
    }
  });

  it("keeps hairlines inside the surface guardrails", () => {
    for (const theme of THEMES) {
      const palette = buildPalette(theme, "blue");
      const card = role(palette, "surface-container-low");
      const hairline = contrastRatio(role(palette, "outline-variant"), card);
      const soft = contrastRatio(role(palette, "outline-soft"), card);
      expect(hairline, `${theme} outline-variant on card`).toBeGreaterThanOrEqual(1.25);
      expect(hairline, `${theme} outline-variant on card`).toBeLessThanOrEqual(1.65);
      expect(soft, `${theme} outline-soft on card`).toBeGreaterThanOrEqual(1.08);
      expect(soft, `${theme} outline-soft on card`).toBeLessThanOrEqual(1.2);
    }
  });

  it("keeps the surface ladder inside the house guardrails", () => {
    for (const theme of THEMES) {
      const palette = buildPalette(theme, "blue");
      const rungs = SURFACES.slice(1).map((surface) => role(palette, surface));
      const adjacentLimit = theme === "light" ? 1.1 : 1.06;
      const topLimit = theme === "light" ? 1.3 : 1.18;
      for (let index = 1; index < rungs.length; index += 1) {
        const ratio = contrastRatio(rungs[index - 1] as string, rungs[index] as string);
        expect(ratio, `${theme} rung ${index} to ${index + 1}`).toBeLessThanOrEqual(adjacentLimit);
      }
      const top = contrastRatio(rungs[rungs.length - 1] as string, role(palette, "background"));
      expect(top, `${theme} top rung vs page`).toBeLessThanOrEqual(topLimit);
    }
  });
});
