// §116: shared fixtures for the autonomy tests.

/** A review's `## Live check`, all-agent and passing; `over` edits the pieces. */
export function reviewText({ steps, lines, result = 'result: pass', history = '' } = {}) {
  const listed = steps ?? ['1. **[agent]** Open the page.', '2. **[agent]** Click the thing.', '3. **[agent]** Reload.'];
  const stepLines = lines ?? ['- step 1 [agent]: pass', '- step 2 [agent]: pass — page loaded', '- step 3 [agent]: pass'];
  return ['# §9 review: x', '', 'verdict: attest', 'tier: attested', 'reviewed-commit: abc1234', 'round: 1', 'sampled: no', 'diff-read: not-needed', '', '## Live check', '', '**Steps:**', ...listed, '', '### Result (round 1)', '', result, ...stepLines, '', history].join('\n');
}
