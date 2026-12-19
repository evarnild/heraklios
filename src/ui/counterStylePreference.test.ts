import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  COUNTER_STYLE_STORAGE_KEY,
  counterStyle,
  resetCounterStyleForTests,
  resolveCounterStyle,
  setCounterStyle,
} from './counterStylePreference';

function fakeStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (k: string) => data[k] ?? null,
    setItem: (k: string, v: string) => {
      data[k] = v;
    },
  };
}

describe('resolveCounterStyle', () => {
  it('maps exactly "scanned" to scanned', () => {
    expect(resolveCounterStyle('scanned')).toBe('scanned');
  });
  it('maps everything else to vector', () => {
    for (const v of [null, undefined, '', 'Scanned', 'SCANNED', 'vector', 'png', 'x']) expect(resolveCounterStyle(v)).toBe('vector');
  });
});

describe('the counter style store', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    resetCounterStyleForTests();
  });

  it('is vector by default and reads a stored choice', () => {
    vi.stubGlobal('localStorage', fakeStorage());
    expect(counterStyle()).toBe('vector');
    resetCounterStyleForTests();
    vi.stubGlobal('localStorage', fakeStorage({ [COUNTER_STYLE_STORAGE_KEY]: 'scanned' }));
    expect(counterStyle()).toBe('scanned');
  });

  it('persists a choice under heraklios.counterStyle and round-trips', () => {
    const storage = fakeStorage();
    vi.stubGlobal('localStorage', storage);
    setCounterStyle('scanned');
    expect(COUNTER_STYLE_STORAGE_KEY).toBe('heraklios.counterStyle');
    expect(storage.data['heraklios.counterStyle']).toBe('scanned');
    resetCounterStyleForTests();
    expect(counterStyle()).toBe('scanned');
    setCounterStyle('vector');
    resetCounterStyleForTests();
    expect(counterStyle()).toBe('vector');
  });

  it('reads vector from a throwing store and keeps a write in memory', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    });
    expect(counterStyle()).toBe('vector');
    setCounterStyle('scanned');
    expect(counterStyle()).toBe('scanned');
  });
});
