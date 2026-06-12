# Adding a flag

Hoist never authors flag artwork. Every flag is sourced from an existing
project — Wikimedia Commons first, MIT-licensed repos (e.g.
stephfuchs/queer-flags-as-svg) second — cleaned once on the way into the
repo, and vendored. There is no build step; this is repo maintenance.

## Intake checklist

1. **Fetch** the raw file:
   `curl -L -o /tmp/raw-<slug>.svg '<direct file URL>'`
2. **Verify the license** on the source page (for Commons, the file page's
   licensing box) *at fetch time* — files get re-uploaded and relicensed.
   Note designer and year from the description.
3. **Clean + gate**:
   `python3 tools/clean-flag.py /tmp/raw-<slug>.svg <slug> > flags/<slug>.svg`
   The script strips cruft and **hard-fails** on anything that breaks embed
   rules. If it rejects the file, flatten the geometry upstream or re-source
   — never weaken the gate.
4. **Visual check**: open `flags/<slug>.svg` in a browser next to the
   source's own render.
5. **Record provenance** in `flags/flags.json`: slug, display name,
   designer, year, file, `source` (the human-readable source page),
   `fileUrl` (the exact file fetched), `license` (copied verbatim — don't
   normalize e.g. "Copyrighted free use" to "Public domain"), `retrieved`
   (today's date), `anchor` (the explainer section, `#<slug>`).
6. **Explainer entry**: add the flag's section to `about.html` (history,
   source link, license line) — the manifest `anchor` must resolve.

## Invariants the gate enforces (and why)

- **No `id` attributes, no `defs`/`clipPath`/`use`.** Embeds are pasted
  inline, possibly several per page; ids would collide. Prefixing isn't
  enough — pasting the *same* flag twice still duplicates ids. If future
  artwork genuinely needs clipping, first preference is pre-flattening the
  geometry; last resort is teaching `buildSnippet()` in `generator.js` to
  rewrite ids with a per-copy suffix at assembly time.
- **No `<style>`, `class`, or `style=""` in artwork.** Snippets must survive
  CMS sanitizers; presentation attributes only.
- **No scripts, images, text, or external references.** Embeds make no
  requests and carry no behavior, ever.
- **`viewBox` guaranteed, root `width`/`height` dropped.** The generator
  reads the viewBox off the file as the single source of truth and sets its
  own viewport for the S/M/L bounding box.
- **No artwork-level `<title>`/`<desc>`.** The generator copies the SVG's
  inner markup verbatim; a leftover title would shadow the user's label.
- **No inter-element whitespace.** Keeps the emitted snippet a single line.
