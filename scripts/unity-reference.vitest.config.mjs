// The Node half of the parity gate (§85, B13 step 2, plan assumption 2): a
// second vitest config whose only file computes the reference. Its file name
// does not match the main config's `include`, so `npm test` never runs it.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['scripts/unity-reference.vitest.mjs'],
    testTimeout: 300_000,
  },
});
