// Who holds an intent (§110 B9-B11). Pure: no git, no fs. The git half is
// holder-io.mjs; `npm run hold` is hold.mjs; spawn-intent.mjs and the
// orchestrator use the verdict.
import { insertAfterKey } from './deliver-lib.mjs';

/** The empty holder parses as `[]` (an empty value); a set one is a string. Null when empty. */
export const heldBy = (holder) => (typeof holder === 'string' && holder !== '' ? holder : null);

/**
 * Whether `me` (this clone's `<handle>@<computer>`) may work on the intent:
 * `free` (empty holder: the first /spawn or /auto takes it), `mine`, or
 * `other`, with the refusal text naming who holds it and the handover command.
 *
 * @returns {{state:'free'|'mine'|'other', holder:string|null, message:string|null}}
 */
export function holderVerdict({ id, holder, me }) {
  const who = heldBy(holder);
  if (!who) return { state: 'free', holder: null, message: null };
  if (who === me) return { state: 'mine', holder: who, message: null };
  return {
    state: 'other',
    holder: who,
    message: `\u00a7${id} is held by ${who}. To take it over (on the person's explicit request), run on this computer: npm run hold -- ${id}`,
  };
}

/**
 * Sets `holder: <who>`: replaces the line when present, otherwise inserts it
 * after `slug:` (never next to the lines a branch edits, so a main-side write
 * merges cleanly). Every other line and ending stays byte for byte.
 */
export function setHolder(text, who) {
  return insertAfterKey(text, 'slug', 'holder', who);
}
