// The bundle's entry (§85, B5): the one supported entry, `hostJson`, exposed as
// the global `H`. The Unity shell's worker calls only `H.*`, with strings.
// Not imported by the game; `scripts/unity-bundle.mjs` is the only reader.
import { createHostJson } from '../src/engine/hostJson';

(globalThis as Record<string, unknown>).H = createHostJson();
