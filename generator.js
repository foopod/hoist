"use strict";

// The default link target baked into copied snippets. The ONLY
// deploy-coupled value in the codebase — set this to the final URL of
// about.html before announcing (see README).
const EXPLAINER_URL = "https://foopod.github.io/hoist/about.html";

const VERSION = "v1";

// 5:3 bounding box (width = round(height * 5/3)). Flags keep their own aspect
// ratio, centered, so all embeds have a uniform footprint. Heights in px:
// xs 18, s 24, m 32, l 48, xl 64 — deliberately small; it's a little flag.
const SIZES = {
  xs: { w: 30, h: 18 },
  s:  { w: 40, h: 24 },
  m:  { w: 53, h: 32 },
  l:  { w: 80, h: 48 },
  xl: { w: 107, h: 64 },
};

const flagCache = new Map();
const flagMeta = new Map(); // slug -> manifest entry (display name, etc.)
let renderToken = 0;
let statusTimer;

const $ = (id) => document.getElementById(id);

function escapeAttr(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;")
          .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function escapeText(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
}

async function loadFlag(slug) {
  if (flagCache.has(slug)) return flagCache.get(slug);
  const res = await fetch(`flags/${slug}.svg`);
  if (!res.ok) throw new Error(`fetching flags/${slug}.svg: ${res.status}`);
  const text = (await res.text()).trim();

  // Defense in depth: the artwork is gated at intake, but confirm it still
  // parses before injecting it anywhere.
  const doc = new DOMParser().parseFromString(text, "image/svg+xml");
  if (doc.querySelector("parsererror")) {
    throw new Error(`flags/${slug}.svg is not well-formed SVG`);
  }

  // Snippets copy the artwork's inner markup byte-for-byte as stored, so
  // extract it from the source text rather than reserializing the DOM
  // (which would sprinkle xmlns declarations on every child).
  const viewBox = text.match(/viewBox="([^"]+)"/)?.[1];
  const inner = text.slice(text.indexOf(">") + 1, text.lastIndexOf("</svg>"));
  if (!viewBox || !inner) throw new Error(`flags/${slug}.svg missing viewBox`);

  const flag = { viewBox, inner };
  flagCache.set(slug, flag);
  return flag;
}

function readState() {
  return {
    slug: $("flag").value,
    size: document.querySelector('input[name="size"]:checked').value,
    linkOn: $("link-on").checked,
    url: $("link-url").value,
    label: $("label").value,
  };
}

function buildSnippet(state, flag) {
  const { w, h } = SIZES[state.size];
  // tip: the optional message. Shown to sighted users as a hover tooltip
  // (title / <title>, message alone — they never see the flag name), and
  // folded into the accessible name so screen-reader users reliably hear it.
  // The linked badge also notes "(opens in a new tab)" in its name, since
  // screen readers don't announce target="_blank" on their own.
  const tip = state.label.trim();
  const message = tip ? ` — ${tip}` : "";
  const name = `${flag.name} flag${message}`;
  const linkName = `${flag.name} flag (opens in a new tab)${message}`;
  const comment = `<!-- hoist ${VERSION} / ${state.slug} -->`;
  const svgOpen =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"` +
    ` viewBox="${flag.viewBox}" preserveAspectRatio="xMidYMid meet"`;

  if (state.linkOn) {
    const url = state.url.trim() || EXPLAINER_URL;
    const title = tip ? ` title="${escapeAttr(tip)}"` : "";
    // Open in a new tab: the badge lives on someone else's page, so a click
    // shouldn't navigate the visitor away from it. noopener guards against
    // reverse-tabnabbing; noreferrer also keeps the destination from learning
    // which site the visitor came from (in keeping with the no-tracking ethos).
    return `${comment}<a href="${escapeAttr(url)}" target="_blank" rel="noopener noreferrer"` +
      ` aria-label="${escapeAttr(linkName)}"${title}` +
      ` style="display:inline-block;line-height:0;vertical-align:middle">` +
      `${svgOpen} aria-hidden="true" focusable="false">${flag.inner}</svg></a>`;
  }
  const titleEl = tip ? `<title>${escapeText(tip)}</title>` : "";
  return `${comment}${svgOpen} role="img" aria-label="${escapeAttr(name)}"` +
    ` style="vertical-align:middle">${titleEl}${flag.inner}</svg>`;
}

async function render() {
  const token = ++renderToken;
  const state = readState();
  $("link-url").disabled = !state.linkOn;

  let flag;
  try {
    flag = await loadFlag(state.slug);
  } catch (err) {
    showError(err.message);
    return;
  }
  if (token !== renderToken) return; // a newer render superseded this one

  const snippet = buildSnippet(state, { ...flag, name: flagMeta.get(state.slug).name });
  $("output").value = snippet;
  $("charcount").textContent = `${snippet.length} characters`;
  // Our own gated artwork plus entity-escaped user text; injecting it into
  // both swatches doubles as a permanent same-page duplication test.
  for (const swatch of document.querySelectorAll(".swatch")) {
    swatch.innerHTML = snippet;
  }
}

async function copy() {
  const status = $("copy-status");
  clearTimeout(statusTimer);
  try {
    await navigator.clipboard.writeText($("output").value);
    status.textContent = "Copied to clipboard.";
  } catch {
    $("output").select();
    status.textContent = "Copy failed — the snippet is selected, copy it manually.";
  }
  statusTimer = setTimeout(() => { status.textContent = ""; }, 2500);
}

function showError(detail) {
  const existing = document.querySelector("main .error");
  if (existing) existing.remove();
  const p = document.createElement("p");
  p.className = "error";
  p.textContent =
    `Could not load flag data (${detail}). If you opened this page from a ` +
    `file, serve it over HTTP instead — e.g. "python3 -m http.server" in ` +
    `the project folder, then open http://localhost:8000.`;
  document.querySelector("main").prepend(p);
}

async function init() {
  let manifest;
  try {
    const res = await fetch("flags/flags.json");
    if (!res.ok) throw new Error(`fetching flags/flags.json: ${res.status}`);
    manifest = await res.json();
  } catch (err) {
    showError(err.message);
    return;
  }

  const select = $("flag");
  for (const flag of manifest.flags) {
    flagMeta.set(flag.slug, flag);
    select.add(new Option(flag.name, flag.slug));
  }

  $("controls").addEventListener("input", render);
  $("copy").addEventListener("click", copy);
  // The preview renders the live <a>; keep it focusable (so the a11y tree
  // can be inspected) but never let it navigate away mid-edit.
  document.querySelector(".preview")
    .addEventListener("click", (e) => e.preventDefault());

  await render();
}

init();
