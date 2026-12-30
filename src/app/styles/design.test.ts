import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { lint } from "@google/design.md/linter";
import { describe, expect, it } from "vitest";

const design = readFileSync("DESIGN.md", "utf8");
const scss = readFileSync("src/app/styles/global.scss", "utf8");

const PALETTE =
  /\b[a-z]+-(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone)-\d{2,3}\b/g;
const HEX = /#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi;
// the solid colours are for surfaces; words use text-success-text and so on
const SOLID_TEXT = /\btext-(?:success|warning|destructive)(?![-\w])/g;
/** Names of clothing colours found by the camera: data, not styling. */
const COLOUR_DATA = ["src/entities/journal/lib/present.ts"];

/** "217 91% 50%" by name, from one block of the theme */
function themeColours(block: string) {
  return Object.fromEntries(
    Array.from(block.matchAll(/--([\w-]+): (\d+ \d+% \d+%);/g), (m) => [
      m[1],
      m[2],
    ]),
  );
}

function designColours(yaml: string, indent: string) {
  const line = new RegExp(`^${indent}([\\w-]+): "hsl\\(([^)]+)\\)"$`, "gm");
  return Object.fromEntries(
    Array.from(yaml.matchAll(line), (m) => [m[1], m[2]]),
  );
}

function hardCoded(file: string, text: string) {
  return [
    ...(text.match(PALETTE) ?? []),
    ...(text.match(SOLID_TEXT) ?? []),
    ...(COLOUR_DATA.includes(file) ? [] : (text.match(HEX) ?? [])),
  ].map((found) => `${file}: ${found}`);
}

describe("DESIGN.md", () => {
  it("is valid and every colour pair is readable", () => {
    const { findings } = lint(design);
    expect(
      findings
        .filter((f) => f.severity !== "info")
        .map((f) => `${f.path}: ${f.message}`),
    ).toEqual([]);
  });

  it.each([
    ["light", "  ", scss.split(".dark {")[0]],
    ["dark", "    ", scss.split(".dark {")[1]],
  ])("has the same %s colours as the theme", (_, indent, block) => {
    const documented = designColours(design, indent);
    const theme = themeColours(block);
    expect(Object.keys(documented).length).toBeGreaterThan(15);
    expect(theme).toMatchObject(documented);
  });
});

describe("components", () => {
  it("use the theme's colours", () => {
    const files = readdirSync("src", { recursive: true, encoding: "utf8" })
      .map((f) => join("src", f))
      .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f));
    expect(files.length).toBeGreaterThan(100);
    expect(files.flatMap((f) => hardCoded(f, readFileSync(f, "utf8")))).toEqual(
      [],
    );
  });

  it("are caught when they do not", () => {
    expect(
      hardCoded("a.tsx", "hover:bg-green-700 text-success #1d4ed8"),
    ).toHaveLength(3);
    expect(hardCoded("a.tsx", "text-success-text bg-success")).toEqual([]);
  });
});
