import { describe, expect, test } from 'vitest';
import { plugins } from '../../src/plugins';
import { definePlugin } from '../../src/plugins/types';

describe('plugin registry', () => {
  test('_example 플러그인이 자동 등록되고 order 오름차순이다', () => {
    expect(plugins.some((p) => p.id === 'example')).toBe(true);
    const orders = plugins.map((p) => p.order);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
  });

  test('definePlugin 은 기본값(order 100, defaultEnabled true)을 채운다', () => {
    const p = definePlugin({ id: 'x', title: 'X' });
    expect(p.order).toBe(100);
    expect(p.defaultEnabled).toBe(true);
  });

  test('id 가 비어 있으면 throw', () => {
    expect(() => definePlugin({ id: '', title: 'X' })).toThrow();
  });
});
