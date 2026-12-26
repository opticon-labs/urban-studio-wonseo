import { describe, expect, test } from 'vitest';
import { sampleHeight, floorsToHeight, type TerrainGrid } from '../../src/shared/terrain';

function grid(): TerrainGrid {
  // 3x3, res 10, 높이 = x/10 (0,1,2)
  const heights = new Float32Array([0, 1, 2, 0, 1, 2, 0, 1, 2]);
  return { originX: 0, originY: 0, cols: 3, rows: 3, res: 10, heights, minZ: 0, maxZ: 2, flat: false };
}

describe('sampleHeight', () => {
  test('격자점에서 정확한 값', () => {
    expect(sampleHeight(grid(), 10, 0)).toBeCloseTo(1);
  });
  test('중간은 쌍선형 보간', () => {
    expect(sampleHeight(grid(), 5, 5)).toBeCloseTo(0.5);
  });
  test('격자 밖은 가장자리 값으로 클램프', () => {
    expect(sampleHeight(grid(), 100, -50)).toBeCloseTo(2);
    expect(sampleHeight(grid(), -100, 500)).toBeCloseTo(0);
  });
});

describe('floorsToHeight', () => {
  test.each([
    [0, 3.5],
    [null, 3.5],
    [undefined, 3.5],
    [4, 14],
  ])('%s층 → %s m', (f, h) => {
    expect(floorsToHeight(f as number | null | undefined)).toBe(h);
  });
});
