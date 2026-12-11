import { describe, expect, it } from "vitest";
import { appCss } from "./css-rule-body";
import { parseStyleRules } from "./css-style-rules";

/**
 * Settings → General → Appearance has two type groups, Sidebar and
 * Transcript. The Sidebar font and weight are the interface's
 * (`--font-sans`, the body weight tokens on :root). The Transcript font and
 * weight are the editor's, and the transcript itself must draw in them, not
 * only the reply box: what you write matches what you read.
 *
 * The transcript gets them by scope, not per rule: its text inherits the
 * family, and inside it the body weight tokens point at the editor's, so a
 * transcript rule that names `--font-weight-regular` follows the
 * Transcript weight. Checked in headless Chromium when written: a picked
 * Transcript font drew transcript text and the launchpad's submitted
 * message while the sidebar kept the Sidebar font.
 */
const rules = parseStyleRules(appCss).filter((rule) => rule.atRules.length === 0);

function scopeOf(selector: string): string {
  const rule = rules.find((candidate) =>
    candidate.selectors.includes(selector) && candidate.body.includes("--font-editor"));
  expect(rule, `${selector} takes the transcript type`).toBeDefined();
  return rule?.body ?? "";
}

describe("transcript font scope", () => {
  for (const selector of [".transcript-list", ".launchpad-submitted-message"]) {
    it(`draws ${selector} in the Transcript font and weight`, () => {
      const body = scopeOf(selector);
      expect(body).toMatch(/font-family:\s*var\(--font-editor\);/);
      expect(body).toMatch(/font-weight:\s*var\(--editor-font-weight\);/);
      expect(body).toMatch(/--font-weight-regular:\s*var\(--editor-font-weight\);/);
      expect(body).toMatch(/--font-weight-medium:\s*var\(--editor-font-weight-medium\);/);
    });
  }

  it("lifts medium transcript text with the Transcript weight, as the Sidebar weight does", () => {
    const bold = rules.find((rule) => rule.selectors.includes(':root[data-editor-weight="bold"]'));
    expect(bold?.body).toMatch(/--editor-font-weight:\s*600;/);
    expect(bold?.body).toMatch(/--editor-font-weight-medium:\s*600;/);
  });
});
