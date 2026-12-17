import { describe, expect, it } from "vitest";
import { appCss as css, firstCssRuleBody as ruleBody } from "./css-rule-body";

/**
 * Locks how the editor font (Settings → General → Appearance → Editor font)
 * reaches the transcript.
 *
 * Transcript prose used to inherit `--font-sans`, so the only font that
 * moved it was the interface font, and a picked editor font changed the
 * composer but not the thread it writes into. Prose now reads
 * `--font-transcript`, which follows the editor family. A body surface
 * added later that sizes itself by `--transcript-text-size` but forgets the
 * family would quietly stay on the interface font.
 */

// Transcript rules that read the transcript size but are labels, toggles or
// status lines rather than prose, or are not transcript text at all. They
// keep the interface font on purpose.
const NOT_PROSE = new Set([
  ".transcript-work-phase-group__toggle",
  ".transcript-work-phase-group__label",
  ".transcript-activity__label",
  ".transcript-reasoning__toggle",
  ".transcript-reasoning__status",
  ".file-preview__code",
  ".file-preview__plain",
  ".queued-message-inspector",
  // A writing surface: it reads --font-editor directly.
  ".transcript-plan__feedback-input",
]);

/** Innermost `selector { body }` rules, comments removed. */
function innermostRules(source: string): Array<{ selector: string; body: string }> {
  const stripped = source.replace(/\/\*[\s\S]*?\*\//g, "");
  return [...stripped.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((match) => ({
    selector: match[1]!.trim().replace(/\s+/g, " "),
    body: match[2]!,
  }));
}

describe("transcript font", () => {
  it("follows the editor family, which follows the interface until picked", () => {
    expect(ruleBody(":root")).toMatch(/--font-transcript:\s*var\(--font-editor\);/);
    expect(ruleBody(":root")).toMatch(/--font-editor:\s*var\(--font-sans\);/);
    expect(ruleBody(":root[data-editor-font]")).toMatch(
      /--font-editor:\s*var\(--editor-font-family\),\s*var\(--font-sans\);/,
    );
  });

  it("sets every transcript prose surface in the transcript family", () => {
    const sized = innermostRules(css).filter(({ selector, body }) =>
      /font-size:[^;]*var\(--transcript-text-size\)/.test(body)
      && !selector.startsWith(":root"));
    expect(sized.length).toBeGreaterThan(10);

    const missing = sized
      // A grouped rule is exempt only when every selector in it is.
      .filter(({ selector }) =>
        !selector.split(",").every((part) => NOT_PROSE.has(part.trim())))
      .filter(({ body }) => !/font-family:\s*var\(--font-transcript\);/.test(body))
      .map(({ selector }) => selector);
    expect(missing, "add font-family: var(--font-transcript), or list it in NOT_PROSE")
      .toEqual([]);

    // The message body is the one that matters most: markdown inherits it.
    expect(ruleBody(".transcript-message__text")).toMatch(
      /font-family:\s*var\(--font-transcript\);/,
    );
  });

  it("leaves code in the monospace font", () => {
    expect(ruleBody(".transcript-message__code")).toMatch(/font-family:\s*var\(--font-mono\);/);
    expect(ruleBody(".transcript-message__pre code")).toMatch(
      /font-family:\s*var\(--font-mono\);/,
    );
  });
});
