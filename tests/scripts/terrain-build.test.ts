import { describe, expect, test } from 'vitest';
import { buildTerrainGrid, baseZOf } from '../../scripts/lib/terrain-build';
import { sampleHeight } from '../../src/shared/terrain';

function noNaN(h: Float32Array) {
  for (let i = 0; i < h.length; i++) if (!Number.isFinite(h[i])) return false;
  return true;
}

describe('buildTerrainGrid', () => {
  test('두 등고선 사이를 선형 보간한다', () => {
    const g = buildTerrainGrid({
      contours: [
        { coords: [[0, 0], [100, 0]], z: 0 },
        { coords: [[0, 100], [100, 100]], z: 10 },
      ],
      spots: [],
      bbox: { minX: 0, minY: 0, maxX: 100, maxY: 100 },
      res: 2,
    });
    expect(g.flat).toBe(false);
    expect(Math.abs(sampleHeight(g, 50, 50) - 5)).toBeLessThan(0.3);
    expect(Number.isFinite(sampleHeight(g, 50, 150))).toBe(true);
    expect(noNaN(g.heights)).toBe(true);
  });

  test('표고점 3개면 평면 보간, 껍질 밖도 유한값', () => {
    const g = buildTerrainGrid({
      contours: [],
      spots: [
        { x: 0, y: 0, z: 0 },
        { x: 100, y: 0, z: 10 },
        { x: 0, y: 100, z: 20 },
      ],
      bbox: { minX: -50, minY: -50, maxX: 150, maxY: 150 },
      res: 5,
    });
    expect(Math.abs(sampleHeight(g, 20, 20) - 6)).toBeLessThan(0.3); // z = x/10 + y/5
    expect(noNaN(g.heights)).toBe(true);
  });

  test('입력이 없으면 평지', () => {
    const g = buildTerrainGrid({ contours: [], spots: [], bbox: { minX: 0, minY: 0, maxX: 10, maxY: 10 } });
    expect(g.flat).toBe(true);
    expect(Array.from(g.heights).every((v) => v === 0)).toBe(true);
  });

  test('셀 수가 4,000,000을 넘지 않도록 해상도를 키운다', () => {
    const g = buildTerrainGrid({
      contours: [{ coords: [[0, 0], [5000, 5000]], z: 1 }],
      spots: [],
      bbox: { minX: 0, minY: 0, maxX: 5000, maxY: 5000 },
      res: 2,
    });
    expect(g.cols * g.rows).toBeLessThanOrEqual(4_000_000);
    expect(g.res).toBeGreaterThanOrEqual(3);
  });
});

describe('baseZOf', () => {
  test('footprint 정점 높이의 최소값', () => {
    const g = buildTerrainGrid({
      contours: [
        { coords: [[0, 0], [100, 0]], z: 0 },
        { coords: [[0, 100], [100, 100]], z: 10 },
      ],
      spots: [],
      bbox: { minX: 0, minY: 0, maxX: 100, maxY: 100 },
    });
    const z = baseZOf({ type: 'Polygon', coordinates: [[[10, 20], [20, 20], [20, 60], [10, 60], [10, 20]]] }, g);
    expect(Math.abs(z - 2)).toBeLessThan(0.3);
  });
});
