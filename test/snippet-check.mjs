// Dev-only check, no dependencies: run the production buildSnippet()
// against vendored artwork and byte-match the output to frozen reference
// snippets. The snippet format is the product contract — if these strings
// change, that's a version bump, not a refactor.
//
// Usage: node test/snippet-check.mjs   (from the repo root or anywhere)

import { loadGenerator } from "./load-generator.mjs";

const { loadFlag, buildSnippet, EXPLAINER_URL } = await loadGenerator();

// Display names as they appear in flags.json (the generator passes these in).
const NAMES = { transgender: "Transgender", progress: "Progress Pride" };

const inner =
  '<rect fill="#5BCEFA" width="800" height="480" />' +
  '<rect fill="#F5A9B8" width="800" height="288" y="96" />' +
  '<rect fill="#FFF" width="800" height="96" y="192" />';

const cases = [
  {
    // No message: aria-label names the flag, no title (no tooltip).
    name: "transgender L, link on, no message",
    state: { slug: "transgender", size: "l", linkOn: true, url: "", label: "" },
    expected:
      '<!-- hoist v1 / transgender -->' +
      `<a href="${EXPLAINER_URL}"` +
      ' target="_blank" rel="noopener noreferrer"' +
      ' aria-label="Transgender flag (opens in a new tab)"' +
      ' style="display:inline-block;line-height:0;vertical-align:middle">' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="48"' +
      ' viewBox="0 0 800 480" preserveAspectRatio="xMidYMid meet"' +
      ' aria-hidden="true" focusable="false">' + inner + '</svg></a>',
  },
  {
    // No message: SVG named by aria-label, no <title> child (no tooltip).
    name: "transgender L, link off, no message",
    state: { slug: "transgender", size: "l", linkOn: false, url: "", label: "" },
    expected:
      '<!-- hoist v1 / transgender -->' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="48"' +
      ' viewBox="0 0 800 480" preserveAspectRatio="xMidYMid meet"' +
      ' role="img" aria-label="Transgender flag"' +
      ' style="vertical-align:middle">' + inner + '</svg>',
  },
  {
    // Message present, link off: aria-label = flag name + message (so SR
    // hears the message), <title> = message alone (sighted tooltip).
    name: "transgender M, link off, with message",
    state: { slug: "transgender", size: "m", linkOn: false, url: "",
             label: "all are welcome here" },
    expected:
      '<!-- hoist v1 / transgender -->' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="53" height="32"' +
      ' viewBox="0 0 800 480" preserveAspectRatio="xMidYMid meet"' +
      ' role="img" aria-label="Transgender flag — all are welcome here"' +
      ' style="vertical-align:middle">' +
      '<title>all are welcome here</title>' + inner + '</svg>',
  },
  {
    // Escaping: name = flag + message (aria-label), tooltip = message (title).
    name: "escaping: message with quotes/ampersand, URL with ampersand",
    state: {
      slug: "transgender", size: "s", linkOn: true,
      url: "https://example.com/?a=1&b=2", label: 'Safe "space" & more <3',
    },
    expected:
      '<!-- hoist v1 / transgender -->' +
      '<a href="https://example.com/?a=1&amp;b=2"' +
      ' target="_blank" rel="noopener noreferrer"' +
      ' aria-label="Transgender flag (opens in a new tab) — Safe &quot;space&quot; &amp; more &lt;3"' +
      ' title="Safe &quot;space&quot; &amp; more &lt;3"' +
      ' style="display:inline-block;line-height:0;vertical-align:middle">' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="24"' +
      ' viewBox="0 0 800 480" preserveAspectRatio="xMidYMid meet"' +
      ' aria-hidden="true" focusable="false">' + inner + '</svg></a>',
  },
];

let failed = 0;
for (const { name, state, expected } of cases) {
  const flag = await loadFlag(state.slug);
  const got = buildSnippet(state, { ...flag, name: NAMES[state.slug] });
  if (got === expected) {
    console.log(`ok   ${name}`);
  } else {
    failed++;
    console.error(`FAIL ${name}\n  expected: ${expected}\n  got:      ${got}`);
  }
}

// Sanitizer-resistance invariants on every emitted snippet shape.
for (const slug of ["transgender", "progress"]) {
  for (const linkOn of [true, false]) {
    const flag = await loadFlag(slug);
    const s = buildSnippet(
      { slug, size: "xl", linkOn, url: "", label: "" },
      { ...flag, name: NAMES[slug] });
    const bad =
      /class=|<style|<script|\son[a-z]+=/i.test(s) ||
      (s.match(/style="/g) || []).length !== 1 ||
      /\sid=/.test(s) || s.includes("\n");
    if (bad) {
      failed++;
      console.error(`FAIL invariants ${slug} linkOn=${linkOn}: ${s}`);
    } else {
      console.log(`ok   invariants ${slug} linkOn=${linkOn}`);
    }
  }
}

process.exit(failed ? 1 : 0);
