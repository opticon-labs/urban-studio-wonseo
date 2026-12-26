import { describe, expect, test } from 'vitest';
import { extrudeFootprint } from '../../src/shared/extrude';

describe('extrudeFootprint', () => {
  test('구멍 있는 사각형을 바닥·천장·옆면으로 압출한다', () => {
    const outer = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]];
    const hole = [[4, 4], [6, 4], [6, 6], [4, 6], [4, 4]];
    const m = extrudeFootprint({ type: 'Polygon', coordinates: [outer, hole] }, 5, 3);
    // 바닥+천장: 사각형-구멍 = 8삼각형 × 2 = 16, 옆면: (4+4)변 × 2 = 16 → 32 삼각형
    expect(m.indices.length).toBe(32 * 3);
    const ys = new Set<number>();
    for (let i = 1; i < m.positions.length; i += 3) ys.add(Math.round(m.positions[i] * 1000) / 1000);
    expect([...ys].sort()).toEqual([5, 8]);
    // three 좌표: x=E, z=-N → 북쪽 정점(N=10)은 z=-10
    let minZ = Infinity;
    for (let i = 2; i < m.positions.length; i += 3) minZ = Math.min(minZ, m.positions[i]);
    expect(minZ).toBe(-10);
  });

  test('MultiPolygon은 각 폴리곤을 합친다', () => {
    const sq = (dx: number) => [[dx, 0], [dx + 1, 0], [dx + 1, 1], [dx, 1], [dx, 0]];
    const m = extrudeFootprint({ type: 'MultiPolygon', coordinates: [[sq(0)], [sq(5)]] }, 0, 1);
    expect(m.indices.length).toBe(2 * (2 + 2 + 8) * 3);
  });
});

describe('extrudeFootprint 링 방향', () => {
  const roofNormalY = (ring: number[][]) => {
    const m = extrudeFootprint({ type: 'Polygon', coordinates: [ring] }, 0, 3);
    // 천장 삼각형 = 두 번째 삼각형(첫 번째는 바닥)
    const [a, b, c] = [m.indices[3], m.indices[4], m.indices[5]];
    const p = (i: number) => [m.positions[i * 3], m.positions[i * 3 + 1], m.positions[i * 3 + 2]];
    const [ax, ay, az] = p(a), [bx, by, bz] = p(b), [cx, cy, cz] = p(c);
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    return ux * vz - uz * vx !== 0 || uy * vz - uz * vy !== 0 ? uz * vx - ux * vz : 0; // (u × v).y
  };
  test('시계방향(수치지도) 외곽선도 천장 법선이 위를 향한다', () => {
    expect(roofNormalY([[0, 0], [0, 10], [10, 10], [10, 0], [0, 0]])).toBeGreaterThan(0);
  });
  test('반시계방향 외곽선도 천장 법선이 위를 향한다', () => {
    expect(roofNormalY([[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]])).toBeGreaterThan(0);
  });
});

describe('extrudeFootprint 옆면 법선', () => {
  const outwardCount = (ring: number[][]) => {
    const m = extrudeFootprint({ type: 'Polygon', coordinates: [ring] }, 0, 3);
    const p = (i: number) => [m.positions[i * 3], m.positions[i * 3 + 1], m.positions[i * 3 + 2]];
    let outward = 0, inward = 0;
    for (let t = 0; t < m.indices.length; t += 3) {
      const [a, b, c] = [p(m.indices[t]), p(m.indices[t + 1]), p(m.indices[t + 2])];
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (Math.abs(n[1]) > Math.abs(n[0]) + Math.abs(n[2])) continue; // 바닥·천장 제외
      const cen = [(a[0] + b[0] + c[0]) / 3 - 5, 0, (a[2] + b[2] + c[2]) / 3 + 5]; // 중심 (5, ·, -5)
      if (n[0] * cen[0] + n[2] * cen[2] > 0) outward++; else inward++;
    }
    return { outward, inward };
  };
  test('시계방향 외곽선: 옆면이 모두 바깥을 향한다', () => {
    expect(outwardCount([[0, 0], [0, 10], [10, 10], [10, 0], [0, 0]])).toEqual({ outward: 8, inward: 0 });
  });
  test('반시계방향 외곽선: 옆면이 모두 바깥을 향한다', () => {
    expect(outwardCount([[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]])).toEqual({ outward: 8, inward: 0 });
  });
});
