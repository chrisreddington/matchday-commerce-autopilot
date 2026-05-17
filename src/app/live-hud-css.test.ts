import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

describe("matchday live HUD CSS", () => {
  it("lets fan commentary history expand with the panel instead of creating an inner scrollbar", async () => {
    const css = await readFile("src/app/globals.css", "utf8");
    const logRule = extractRule(css, ".matchday-live-prediction-log");

    expect(logRule).not.toMatch(/max-height\s*:/);
    expect(logRule).not.toMatch(/overflow-y\s*:\s*auto/);
  });

  it("keeps live-page team blooms anchored to the top instead of repeating lower on long pages", async () => {
    const css = await readFile("src/app/globals.css", "utf8");
    const shellRule = extractRule(css, ".matchday-live-shell");
    const themedCanvasRule = extractRule(css, ".matchday-themed-canvas::before");

    expect(shellRule).toContain("var(--matchday-accent");
    expect(shellRule).toContain("var(--matchday-secondary");
    expect(themedCanvasRule).toContain("inset: 0 0 auto");
    expect(themedCanvasRule).toContain("height:");
  });
});

function extractRule(css: string, selector: string) {
  const start = css.indexOf(`${selector} {`);

  if (start < 0) {
    throw new Error(`Missing CSS rule for ${selector}`);
  }

  const bodyStart = css.indexOf("{", start);
  const bodyEnd = css.indexOf("\n}", bodyStart);

  if (bodyStart < 0 || bodyEnd < 0) {
    throw new Error(`Malformed CSS rule for ${selector}`);
  }

  return css.slice(bodyStart + 1, bodyEnd);
}
