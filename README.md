# Hoist

Hoist lets site owners add a small pride flag to their website to signal a
welcoming, safe space for LGBTQIA+ people. It generates a self-contained
snippet you paste once: no CDN, no JavaScript, no tracking, no runtime
dependency on Hoist itself. If this site disappears tomorrow, every embed
keeps working.

## Running locally

No build step, no dependencies. Serve the repo root with any static server:

```sh
python3 -m http.server
```

then open <http://localhost:8000>. (Opening `index.html` via `file://` won't
work — the generator fetches flag artwork with `fetch()`, which needs HTTP.)

## Deploying

Push to GitHub and enable GitHub Pages from the repository root. There is
nothing to build.

**Before announcing:** set `EXPLAINER_URL` at the top of
[generator.js](generator.js) to the final deployed URL of `about.html`. It is
the default link target baked into every copied snippet, and the only
deploy-coupled value in the codebase.

## Embed guarantees

Every snippet the generator emits is:

- inline SVG only — no scripts, no classes, no `<style>` blocks, no external
  requests; styled by a single inline `style` attribute
- frozen at copy time — no auto-updating, no supply chain
- accessible by construction — `aria-label`/`title` on the link, or
  `role="img"` + `<title>` when unlinked
- tagged with a version comment (`<!-- hoist v1 / <flag> -->`) so stale
  embeds can be found later

Known limitation: sanitizers that strip *all* inline SVG (e.g. GitHub
Markdown) will reject the embed. An `<img>` + data-URL flavor is a possible
future addition for those contexts.

## Adding a flag

See [tools/README.md](tools/README.md) for the artwork intake checklist.
Artwork is never authored here — it is sourced (primarily from Wikimedia
Commons), cleaned by `tools/clean-flag.py`, and recorded with source URL and
license in [flags/flags.json](flags/flags.json).

## License

Code: [MIT](LICENSE). Flag artwork: per-file licensing, tracked in
`flags/flags.json` and stated on the explainer page.
