import { describe, expect, test } from 'vitest';
import { interpolateView, nextIndex } from '../../src/plugins/tour/useTourPlayer';

describe('tour', () => {
  test('interpolateView 는 선형 보간하고 t 를 0~1 로 클램프한다', () => {
    const a = { position: [0, 0, 0] as [number, number, number], target: [0, 0, 0] as [number, number, number] };
    const b = { position: [10, 20, 30] as [number, number, number], target: [2, 4, 6] as [number, number, number] };
    expect(interpolateView(a, b, 0.5)).toEqual({ position: [5, 10, 15], target: [1, 2, 3] });
    expect(interpolateView(a, b, 2)).toEqual(b);
    expect(interpolateView(a, b, -1)).toEqual(a);
  });

  test('nextIndex 는 순환한다', () => {
    expect(nextIndex(2, 3, 1)).toBe(0);
    expect(nextIndex(0, 3, -1)).toBe(2);
    expect(nextIndex(0, 0, 1)).toBe(0);
  });
});
