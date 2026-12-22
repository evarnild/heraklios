// §116 B17: the autonomy level chosen beside an intent's Accept button. The
// page rebuilds its tables every few seconds, so the choice lives here, by
// intent id, and not in the select. Pure: no DOM, so it is unit-tested.
export function createLevelChoices() {
  const chosen = new Set(); // the ids at `deliver`; every other one is `supervised`
  return {
    get: (id) => (chosen.has(String(id)) ? 'deliver' : 'supervised'),
    set(id, value) {
      if (value === 'deliver') chosen.add(String(id));
      else chosen.delete(String(id));
    },
  };
}
