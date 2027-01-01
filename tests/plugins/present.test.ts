import { describe, expect, test } from 'vitest';
import { clampIndex, keyToAction, parsePresentFlag, withPresentFlag } from '../../src/plugins/present/present';

describe('parsePresentFlag', () => {
  test('?present 와 ?present=1 은 켜짐, 비슷한 이름은 아님', () => {
    expect(parsePresentFlag('?present')).toBe(true);
    expect(parsePresentFlag('?a=1&present=1')).toBe(true);
    expect(parsePresentFlag('?present=0')).toBe(false);
    expect(parsePresentFlag('?presentation=1')).toBe(false);
    expect(parsePresentFlag('')).toBe(false);
  });
});

describe('withPresentFlag', () => {
  test('켜면 present=1 을 붙이고 끄면 뗀다 (다른 파라미터·해시 유지)', () => {
    expect(withPresentFlag('http://localhost:5173/?a=1#x', true)).toBe('http://localhost:5173/?a=1&present=1#x');
    expect(withPresentFlag('http://localhost:5173/?a=1&present=1', false)).toBe('http://localhost:5173/?a=1');
    expect(withPresentFlag('http://localhost:5173/?present=1', false)).toBe('http://localhost:5173/');
    expect(withPresentFlag('http://localhost:5173/?present=1', true)).toBe('http://localhost:5173/?present=1');
  });
});

describe('keyToAction', () => {
  test('키를 발표 동작으로', () => {
    for (const k of ['ArrowRight', ' ', 'PageDown']) expect(keyToAction(k)).toBe('next');
    for (const k of ['ArrowLeft', 'PageUp']) expect(keyToAction(k)).toBe('prev');
    expect(keyToAction('Home')).toBe('first');
    expect(keyToAction('End')).toBe('last');
    expect(keyToAction('Escape')).toBe('exit');
    expect(keyToAction('3')).toEqual({ goto: 2 });
    expect(keyToAction('0')).toBeNull();
    expect(keyToAction('x')).toBeNull();
  });
});

describe('clampIndex', () => {
  test('범위 안으로', () => {
    expect(clampIndex(-1, 3)).toBe(0);
    expect(clampIndex(5, 3)).toBe(2);
    expect(clampIndex(1, 3)).toBe(1);
    expect(clampIndex(0, 0)).toBe(0);
  });
});
