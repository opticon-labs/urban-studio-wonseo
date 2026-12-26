import { describe, expect, test } from 'vitest';
import { polygonArea, footprintCentroid, summarizeCatchment } from '../../src/plugins/catchment/catchment';
import type { BuildingFeature } from '../../src/core/scene/buildingGeometry';

function box(ufid: string, cx: number, cy: number, w: number, h: number, floors: number): BuildingFeature {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
  return {
    type: 'Feature',
    geometry: { type: 'Polygon', coordinates: [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]] },
    properties: { ufid, floors, height: floors * 3.5, baseZ: 0 },
  };
}

describe('catchment', () => {
  test('polygonArea 는 시계·반시계 상관없이 양수 면적을 준다', () => {
    const ring: [number, number][] = [[0, 0], [10, 0], [10, 5], [0, 5], [0, 0]];
    expect(polygonArea(ring)).toBeCloseTo(50);
    expect(polygonArea([...ring].reverse())).toBeCloseTo(50);
  });

  test('footprintCentroid 는 MultiPolygon 도 처리한다', () => {
    const f = box('a', 10, 20, 4, 4, 1);
    expect(footprintCentroid(f.geometry)).toEqual([10, 20]);
    const m: BuildingFeature = { ...f, geometry: { type: 'MultiPolygon', coordinates: [f.geometry.coordinates as [number, number][][]] } };
    expect(footprintCentroid(m.geometry)).toEqual([10, 20]);
  });

  test('summarizeCatchment 는 반경 안 건물 수와 연면적(바닥면적×층수)을 세고 철거 건물은 뺀다', () => {
    const features = [
      box('in1', 50, 0, 10, 10, 2), // 100 ㎡ × 2 = 200
      box('in2', 0, 100, 20, 10, 3), // 200 ㎡ × 3 = 600
      box('out', 400, 0, 10, 10, 5),
      box('gone', -50, 0, 10, 10, 4),
    ];
    const r = summarizeCatchment(features, ['gone'], [0, 0], 300);
    expect(r.count).toBe(2);
    expect(r.floorArea).toBeCloseTo(800);
    expect(summarizeCatchment(features, [], [0, 0], 300).count).toBe(3);
  });
});
