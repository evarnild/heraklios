// The git half of the inbox (§115 B8): reads the queue and the live-check
// evidence links, hands them to inbox-lib. Shared by inbox.mjs and sessions.mjs.
import { inboxItems } from './inbox-lib.mjs';
import { queueData } from './queue-lib.mjs';
import { queueIo } from './queue-io.mjs';
import { branchFor } from './session-lib.mjs';
import { parseAutoColumn } from './stops-lib.mjs';

/** The first `page: <url>` line of a review.md (the live checker's private page), or null. */
export function reviewPageLink(text) {
  const m = /^\s*(?:- )?page:\s*(https?:\/\/\S+)/m.exec(text ?? '');
  return m ? m[1] : null;
}

/**
 * The inbox items for the repository at `root`. `behind` is the sessions rows
 * (`{ id, behind }`) when the caller has them. A live-check stop's evidence
 * link is read from review.md on the intent's branch, else from main.
 */
export function loadInbox(root, { behind = [] } = {}) {
  const io = queueIo(root);
  const data = queueData(io.collectEntries(), { knownIds: io.allIntentIds() });
  const { problems: _problems, ...groups } = data;
  const entries = Object.values(groups).flat();
  const reviewLinks = {};
  for (const e of entries) {
    if (!parseAutoColumn(e.auto).stopped?.startsWith('live check owed')) continue;
    const path = `intents/${e.id}-${e.slug}/review.md`;
    const text = io.tryGit('show', `${branchFor(e)}:${path}`) ?? io.tryGit('show', `main:${path}`);
    const link = reviewPageLink(text);
    if (link) reviewLinks[e.id] = link;
  }
  return inboxItems(entries, { behind, reviewLinks });
}
