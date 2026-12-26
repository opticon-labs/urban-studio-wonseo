import { describe, expect, test } from 'vitest';
import type { Feature, MultiPolygon, Point } from 'geojson';
import { translateFeature, cropByRadius, dedupeByUfid, bboxOf } from '../../scripts/lib/features';

const pt = (x: number, y: number, props: Record<string, unknown> = {}): Feature<Point> => ({
  type: 'Feature',
  geometry: { type: 'Point', coordinates: [x, y] },
  properties: props,
});

describe('features', () => {
  test('translateFeature는 모든 좌표를 평행이동한다', () => {
    const f: Feature<MultiPolygon> = {
      type: 'Feature',
      properties: {},
      geometry: { type: 'MultiPolygon', coordinates: [[[[10, 20], [30, 20], [30, 40], [10, 20]]]] },
    };
    const t = translateFeature(f, 10, 20) as Feature<MultiPolygon>;
    expect(t.geometry.coordinates).toEqual([[[[0, 0], [20, 0], [20, 20], [0, 0]]]]);
    expect(f.geometry.coordinates[0][0][0]).toEqual([10, 20]); // 원본 불변
  });

  test('cropByRadius는 원점에서 반경 안의 정점이 하나라도 있으면 유지', () => {
    const near = pt(100, 0);
    const far = pt(200, 0);
    expect(cropByRadius([near, far], 150)).toEqual([near]);
  });

  test('dedupeByUfid는 UFID 중복을 하나만 남긴다', () => {
    const a = pt(0, 0, { UFID: 'A' });
    const b = pt(1, 1, { UFID: 'A' });
    const c = pt(2, 2, { UFID: 'B' });
    const d = pt(3, 3, {});
    expect(dedupeByUfid([a, b, c, d])).toEqual([a, c, d]);
  });

  test('bboxOf', () => {
    expect(bboxOf([pt(1, 2), pt(-3, 5)])).toEqual({ minX: -3, minY: 2, maxX: 1, maxY: 5 });
  });
});
