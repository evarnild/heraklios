import type Phaser from 'phaser';
import { describe, expect, it } from 'vitest';
import { bindCycleKeys } from './shortcutKeys';

type Handler = (event: KeyboardEvent) => void;

function fakeKeyboard() {
  const handlers = new Map<string, Handler>();
  const keyboard = { on: (name: string, fn: Handler) => handlers.set(name, fn) } as unknown as Phaser.Input.Keyboard.KeyboardPlugin;
  const press = (init: Partial<KeyboardEvent> = {}): KeyboardEvent => {
    const event = { ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...init } as KeyboardEvent;
    handlers.get('keydown-N')?.(event);
    return event;
  };
  return { keyboard, press, handlers };
}

function bound() {
  const calls: string[] = [];
  const fake = fakeKeyboard();
  bindCycleKeys(fake.keyboard, { next: () => calls.push('next'), previous: () => calls.push('previous') });
  return { calls, ...fake };
}

describe('bindCycleKeys (§100 B6)', () => {
  it('N calls next, once per key event', () => {
    const { calls, press, handlers } = bound();
    expect([...handlers.keys()]).toEqual(['keydown-N']);
    const event = press();
    handlers.get('keydown-N')!(event); // Phaser's re-emit of the same event
    expect(calls).toEqual(['next']);
    press();
    expect(calls).toEqual(['next', 'next']);
  });

  it('Shift+N calls previous', () => {
    const { calls, press } = bound();
    press({ shiftKey: true });
    expect(calls).toEqual(['previous']);
  });

  it('does nothing with Ctrl, Meta or Alt held', () => {
    const { calls, press } = bound();
    press({ ctrlKey: true });
    press({ metaKey: true });
    press({ altKey: true });
    press({ ctrlKey: true, shiftKey: true });
    expect(calls).toEqual([]);
  });

  it('accepts a missing keyboard', () => {
    expect(() => bindCycleKeys(null, { next: () => undefined, previous: () => undefined })).not.toThrow();
  });
});
