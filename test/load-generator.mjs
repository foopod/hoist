// Dev-only helper: evaluate the production generator.js in a bare vm
// context (without booting the page UI) and hand back its functions, with
// loadFlag's fetch backed by the real files on disk.

import { readFile } from "node:fs/promises";
import vm from "node:vm";

export const repoRoot = new URL("..", import.meta.url);

export async function loadGenerator() {
  let src = await readFile(new URL("generator.js", repoRoot), "utf8");
  if (!src.trimEnd().endsWith("init();")) {
    throw new Error("expected generator.js to end with init();");
  }
  src = src.trimEnd().slice(0, -"init();".length);

  const sandbox = {
    fetch: async (path) => {
      const text = await readFile(new URL(path, repoRoot), "utf8");
      return { ok: true, text: async () => text };
    },
    DOMParser: class {
      parseFromString() { return { querySelector: () => null }; }
    },
    Map,
    document: undefined,
  };
  vm.createContext(sandbox);
  vm.runInContext(
    src + "\nthis.api = { loadFlag, buildSnippet, EXPLAINER_URL };", sandbox);
  return sandbox.api;
}
