// Test fixtures (§128 AC1, AC4): output copied from real runs of vitest 5.0.3
// and this repository's `npm run lint` on single scratch files, with the
// checkout path shortened to C:/repo. Stdout and stderr together.

const RUN = '\n RUN  v5.0.3 C:/repo\n\n';
const rule = (title) => `⎯⎯⎯⎯⎯⎯⎯ ${title} ⎯⎯⎯⎯⎯⎯⎯\n`;

export const VITEST_GREEN = `${RUN}
 Test Files  1 passed (1)
      Tests  2 passed (2)
   Start at  15:34:25
   Duration  232ms (transform 48%, import 30%, worker 13%, tests 8%, environment 1%)
`;

export const VITEST_SKIPPED = `${RUN}
 Test Files  2 passed | 1 skipped (3)
      Tests  3 passed | 2 skipped | 1 todo (6)
   Start at  15:34:41
   Duration  377ms (import 43%, transform 33%, worker 17%, tests 7%, environment 1%)
`;

export const VITEST_RED = `${RUN} ❯ scripts/zz/fail.test.mjs (3 tests | 2 failed) 19ms
   ❯ a group (3)
     × adds 14ms
     × fails too 1ms

${rule('Failed Tests 2')}
 FAIL  scripts/zz/fail.test.mjs > a group > adds
AssertionError: expected 2 to be 3 // Object.is equality

- Expected
+ Received

- 3
+ 2

 ❯ scripts/zz/fail.test.mjs:2:60

${rule('[1/2]')}
 FAIL  scripts/zz/fail.test.mjs > a group > fails too
AssertionError: expected 1 to be 2 // Object.is equality

 ❯ scripts/zz/fail.test.mjs:2:102

${rule('[2/2]')}

 Test Files  1 failed (1)
      Tests  2 failed | 1 passed (3)
   Start at  15:34:28
   Duration  349ms (transform 37%, import 29%, tests 22%, worker 12%)
`;

export const VITEST_LOAD_ERROR = `${RUN} ❯ scripts/zz/load.test.mjs (0 test)

${rule('Failed Suites 1')}
 FAIL  scripts/zz/load.test.mjs [ scripts/zz/load.test.mjs ]
Error: Cannot find module './does-not-exist.mjs' imported from C:/repo/scripts/zz/load.test.mjs
 ❯ scripts/zz/load.test.mjs:2:1

${rule('[1/1]')}

 Test Files  1 failed (1)
      Tests  no tests
   Start at  15:34:34
   Duration  356ms (worker 95%, environment 5%)
`;

export const VITEST_PARSE_ERROR = `${RUN} ❯ scripts/zz/syntax.test.mjs (0 test)

${rule('Failed Suites 1')}
 FAIL  scripts/zz/syntax.test.mjs [ scripts/zz/syntax.test.mjs ]
RolldownError: Parse failure: Parse failed with 1 error:
Unexpected token

 Test Files  1 failed (1)
      Tests  no tests
   Start at  15:34:37
`;

/** The summary as printed with FORCE_COLOR=1 (escape bytes as copied). */
export const VITEST_COLOURED = '\n\x1b[1m\x1b[30m\x1b[46m RUN \x1b[49m\x1b[39m\x1b[22m \x1b[36mv5.0.3 \x1b[39m\x1b[90mC:/repo\x1b[39m\n\n\n\x1b[2m Test Files \x1b[22m \x1b[1m\x1b[32m1 passed\x1b[39m\x1b[22m\x1b[90m (1)\x1b[39m\n\x1b[2m      Tests \x1b[22m \x1b[1m\x1b[32m2 passed\x1b[39m\x1b[22m\x1b[90m (2)\x1b[39m\n';

const LINT_ECHO = '\n> heraklios@0.1.0 lint\n> eslint . --max-warnings 17\n\n';

export const LINT_WARNINGS = `${LINT_ECHO}
C:\\repo\\scripts\\zz\\l.mjs
  1:8   warning  Function 'f' has too many parameters (8). Maximum allowed is 7       max-params

✖ 26 problems (8 errors, 18 warnings)

`;

export const LINT_CLEAN = LINT_ECHO;

export const LINT_COLOURED = `${LINT_ECHO}\x1b[0m\x1b[31m\x1b[1m✖ 8 problems (7 errors, 1 warning)\x1b[22m\x1b[39m\x1b[0m\n`;
