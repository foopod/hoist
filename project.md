# Hoist — Project Brief (draft v1)

*Working name: **Hoist** (the edge of a flag nearest the pole; "to hoist a flag" is the action). Domain TBD on an uncommon TLD.*

## Purpose

Hoist lets site owners add a small pride flag to their website to signal a welcoming, safe space for LGBTQIA+ people. It generates a self-contained snippet you paste once: no CDN, no JavaScript, no tracking, no runtime dependency on Hoist itself. If the project site disappears tomorrow, every embed keeps working.

Existing options are either live APIs (a runtime dependency for what is a static image) or bare SVG collections with no accessibility guidance. Hoist is the missing middle: ready-to-paste embeds with the accessibility plumbing already done, and an explainer page that gives the flag meaning beyond decoration.

## MVP scope

A small static generator site that produces an embeddable inline-SVG snippet from these settings:

1. **Flag** — one of ten at launch:
   - Progress (Quasar, 2018)
   - Intersex-inclusive Progress (Vecchietti, 2021)
   - Rainbow (Baker six-stripe)
   - Transgender
   - Bisexual
   - Pansexual
   - Lesbian (five-stripe)
   - Non-binary
   - Asexual
   - Intersex
2. **Size** — S / M / L. (Proposed: 24 px / 48 px / 96 px bounding-box height — provisional, to be eyeballed during build.)
3. **Link** — optional. Default target is the Hoist explainer page; the owner can instead point it at their own inclusion/safety statement, which is encouraged. Link off is fully supported.
4. **Label (alt text)** — optional free text, with a sensible default (wording TBD, something like "This site welcomes LGBTQIA+ people"). Used for screen readers and hover tooltip.

The generator shows a live preview of the snippet against white and black backgrounds.

### Explicitly cut from MVP (revisit later)

- Border option (color/width)
- Hover animation (bounce/zoom) — if added later, opt-in and wrapped in `prefers-reduced-motion`
- `<img>` + data-URL output flavor for Markdown-only contexts
- Flags beyond the launch ten

## Embed output

- **Inline SVG only**, wrapped in an `<a>` when the link is on.
- **Attribute-styled only**: inline `style=""`, no classes, no `<style>` blocks, no scripts — maximally resistant to CMS sanitizers.
- **Aspect ratios preserved.** Each flag keeps its original proportions, centered in a fixed-size transparent bounding box so all embeds have a uniform footprint regardless of flag shape.
- **Accessibility is automatic, not configurable:**
  - Link on → `aria-label` and `title` on the `<a>`; SVG marked `aria-hidden="true"`.
  - Link off → `role="img"` on the SVG with `<title>` (accessible name + native tooltip).
- **Frozen at copy time, by design.** No auto-updating means no supply chain. Each snippet carries a version comment (e.g. `<!-- hoist v1 / progress -->`) so stale embeds are findable later.

## Flag artwork sourcing

We do not author flag SVGs. Artwork is sourced from existing projects — Wikimedia Commons as the primary source (it hosts both Progress variants and all launch stripe flags, with per-file licensing stated), with MIT-licensed repos such as stephfuchs/queer-flags-as-svg as a secondary option for stripe flags.

Sources are inconsistent in dimensions and internal structure; that's fine. Presentation is normalized by the bounding-box wrapper, not by editing artwork. Each flag's record tracks: source URL, license, designer/year, and explainer link.

**Licensing note:** track license per flag. Most stripe flags are free for community use; the Progress flag design has been distributed by Daniel Quasar under a Creative Commons license — verify current terms and reflect them honestly on the explainer page rather than glossing over it.

## Project site

- Static, no backend, no analytics/telemetry. Hostable on GitHub Pages or any static host.
- Pages: **generator** (the tool) and **explainer** (what the badge means, per-flag history links, why a site displays it — this is the default link target, so it must stand on its own).
- The site itself meets the same accessibility bar as the embeds (keyboard operable, visible focus, sensible contrast).

## Non-goals

- No API, no CDN, no hosted images.
- No JavaScript or external requests in any embed.
- No tracking of any kind — embeds or site.
- Not an authority on flag canon; sources are cited so users can verify.

## Open questions

- Domain / TLD choice.
- Default label wording.
- Final S/M/L pixel values.
- License for the project's own code (CC0 vs MIT).
- Contribution process for adding flags post-launch.