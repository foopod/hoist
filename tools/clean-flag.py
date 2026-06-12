#!/usr/bin/env python3
"""Clean a sourced flag SVG and enforce Hoist's artwork invariants.

Usage: clean-flag.py <input.svg> <slug>  > flags/<slug>.svg

Strips cruft (XML prolog, comments, metadata, editor namespaces), guarantees
a viewBox, and HARD-FAILS on anything that would break the embed rules:
sanitizer-hostile constructs, id attributes (two embeds on one page must not
collide), or elements/attributes outside the whitelist. A failure here means
the artwork needs different sourcing or manual flattening — never weaken the
gate to make a file pass.
"""

import re
import sys
import xml.etree.ElementTree as ET

SVG_NS = "http://www.w3.org/2000/svg"

ALLOWED_ELEMENTS = {
    "svg", "g", "path", "rect", "circle", "ellipse",
    "line", "polyline", "polygon",
}

# Elements that carry no geometry; removed without complaint. Artwork-level
# <title>/<desc> are stripped because the generator copies the SVG's inner
# markup verbatim into snippets, where they would shadow the user's label.
STRIP_ELEMENTS = {"metadata", "title", "desc"}

ALLOWED_ATTRS = {
    "fill", "stroke", "stroke-width", "stroke-linejoin", "stroke-linecap",
    "stroke-miterlimit", "fill-rule", "clip-rule", "opacity", "fill-opacity",
    "stroke-opacity", "d", "x", "y", "width", "height", "cx", "cy", "r",
    "rx", "ry", "x1", "y1", "x2", "y2", "points", "transform",
    "viewBox", "preserveAspectRatio",
}

# Harmless attributes silently dropped rather than failed.
STRIP_ATTRS = {"version", "baseProfile", "enable-background",
               "{http://www.w3.org/XML/1998/namespace}space"}

FORBIDDEN_ELEMENTS = {"style", "script", "image", "foreignObject", "use",
                      "defs", "clipPath", "mask", "filter", "a", "text",
                      "tspan", "switch"}


def fail(reason):
    print(f"clean-flag: REJECTED — {reason}", file=sys.stderr)
    sys.exit(1)


def local_name(tag):
    return tag.rsplit("}", 1)[-1] if tag.startswith("{") else tag


def namespace(tag):
    return tag[1:].split("}", 1)[0] if tag.startswith("{") else ""


def parse_length(value, what):
    m = re.fullmatch(r"\s*([0-9.]+)\s*(px)?\s*", value or "")
    if not m:
        fail(f"root {what}={value!r} is not a plain pixel length and there "
             f"is no viewBox to fall back on")
    return m.group(1).rstrip(".")


def clean(elem, slug, is_root=False):
    name = local_name(elem.tag)
    ns = namespace(elem.tag)

    if ns != SVG_NS:
        return None  # foreign-namespace element (sodipodi etc.): strip
    if name in STRIP_ELEMENTS:
        return None
    if name in FORBIDDEN_ELEMENTS:
        fail(f"<{name}> is not allowed in artwork ({slug}); flatten the "
             f"geometry or re-source the file")
    if name not in ALLOWED_ELEMENTS:
        fail(f"unexpected element <{name}> in {slug}")

    for attr in list(elem.attrib):
        attr_name = local_name(attr)
        value = elem.attrib[attr]
        if namespace(attr) not in ("", "http://www.w3.org/XML/1998/namespace"):
            del elem.attrib[attr]           # inkscape:/sodipodi: etc.
            continue
        if attr in STRIP_ATTRS:
            del elem.attrib[attr]
            continue
        if attr_name == "id":
            fail(f"id attribute found in {slug} (id={value!r}); ids are "
                 f"banned so multiple embeds can coexist on one page")
        if attr_name in ("class", "style") or attr_name.startswith("on"):
            fail(f"{attr_name} attribute found in {slug}; embeds must be "
                 f"presentation-attribute styled only")
        if "url(" in value:
            fail(f"url(...) reference in {slug} ({attr_name}={value!r})")
        if is_root and attr_name in ("width", "height", "x", "y"):
            continue  # handled by the viewBox pass below
        if attr_name not in ALLOWED_ATTRS:
            fail(f"unexpected attribute {attr_name!r} on <{name}> in {slug}")

    for child in list(elem):
        if clean(child, slug) is None:
            elem.remove(child)

    # Collapse inter-element whitespace so the generator's verbatim copy of
    # the inner markup stays a single tidy line.
    elem.text = None if (elem.text or "").strip() == "" else elem.text
    elem.tail = None if (elem.tail or "").strip() == "" else elem.tail
    if elem.text or elem.tail:
        fail(f"unexpected text content inside <{name}> in {slug}")
    return elem


def main():
    if len(sys.argv) != 3:
        print(__doc__.strip(), file=sys.stderr)
        sys.exit(2)
    path, slug = sys.argv[1], sys.argv[2]

    try:
        root = ET.parse(path).getroot()  # drops prolog, comments, doctype
    except ET.ParseError as e:
        fail(f"not well-formed XML: {e}")

    if local_name(root.tag) != "svg" or namespace(root.tag) != SVG_NS:
        fail("root element is not <svg> in the SVG namespace")

    if "viewBox" not in root.attrib:
        w = parse_length(root.get("width"), "width")
        h = parse_length(root.get("height"), "height")
        root.set("viewBox", f"0 0 {w} {h}")
    for attr in ("width", "height", "x", "y"):
        root.attrib.pop(attr, None)

    clean(root, slug, is_root=True)

    ET.register_namespace("", SVG_NS)
    sys.stdout.write(ET.tostring(root, encoding="unicode"))
    sys.stdout.write("\n")


if __name__ == "__main__":
    main()
