import { describe, expect, test } from 'vitest';
import { readShp, readShapefile } from '../../scripts/lib/shp';

const FIX = 'tests/fixtures/shp/';

function allCoords(g: unknown, out: number[][] = []): number[][] {
  if (Array.isArray(g) && typeof g[0] === 'number') out.push(g as number[]);
  else if (Array.isArray(g)) for (const c of g) allCoords(c, out);
  else if (g && typeof g === 'object' && 'coordinates' in g) allCoords((g as { coordinates: unknown }).coordinates, out);
  return out;
}

describe('readShp', () => {
  test('폴리곤 레이어를 MultiPolygon으로 읽는다', () => {
    const r = readShp(FIX + 'N3A_E0010001.shp');
    expect(r.shapeType).toBe(5);
    expect(r.geometries).toHaveLength(10);
    for (const g of r.geometries) {
      expect(g?.type).toBe('MultiPolygon');
      for (const [x, y] of allCoords(g)) {
        expect(x).toBeGreaterThan(202000);
        expect(x).toBeLessThan(205000);
        expect(y).toBeGreaterThan(550000);
        expect(y).toBeLessThan(553000);
      }
    }
  });

  test('포인트 레이어를 Point로 읽는다', () => {
    const r = readShp(FIX + 'N3P_F0020000.shp');
    expect(r.geometries).toHaveLength(314);
    expect(r.geometries[0]?.type).toBe('Point');
  });

  test('폴리라인 레이어를 MultiLineString으로 읽는다', () => {
    const r = readShp(FIX + 'N3L_E0020000.shp');
    expect(r.geometries).toHaveLength(82);
    expect(r.geometries[0]?.type).toBe('MultiLineString');
  });
});

describe('readShapefile', () => {
  test('shp와 dbf를 합쳐 Feature 배열을 만든다', () => {
    const fs = readShapefile(FIX + 'N3P_F0020000');
    expect(fs).toHaveLength(314);
    expect(fs[0].type).toBe('Feature');
    expect(fs[0].properties?.수치).toBe(12);
    expect(fs[0].geometry.type).toBe('Point');
  });
});
