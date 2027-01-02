import { describe, expect, it } from 'vitest';
import { digitOf, isLetter, moveOf, turnOf } from '../../src/ui/keys.ts';

describe('keys', () => {
  it('steers with the same four keys on every keyboard layout', () => {
    const layouts = { english: 'wasd', capitals: 'WASD', russian: 'цфыв', greek: 'ςασδ', french: 'zqsd' };
    for (const [name, keys] of Object.entries(layouts))
      expect(['KeyW', 'KeyA', 'KeyS', 'KeyD'].map((code, i) => { const e = { code, key: [...keys][i] as string }; return turnOf(e) ?? moveOf(e); }), name).toEqual(['UP', 'left', 'DOWN', 'right']);
    expect(turnOf({ code: '', key: 'a' })).toBe('left');
    expect(turnOf({ code: 'KeyQ', key: 'a' })).toBeNull(); // French A sits where Q does, and Q turns the free camera
  });
  it('knows the arrows, letters and digits', () => {
    expect(moveOf({ code: 'ArrowUp', key: 'ArrowUp' })).toBe('UP');
    expect(moveOf({ code: 'Space', key: ' ' })).toBeNull();
    expect(isLetter({ code: 'KeyC', key: 'с' }, 'c')).toBe(true); // Cyrillic
    expect(isLetter({ code: 'KeyC', key: 'j' }, 'c')).toBe(false); // Dvorak
    expect(digitOf({ code: 'Digit3', key: '"' })).toBe(3);
    expect(digitOf({ code: 'Numpad2', key: '2' })).toBe(2);
    expect(digitOf({ code: 'KeyW', key: 'w' })).toBe(0);
  });
});
