/** 반경 안 건물 집계. 순수 함수라 테스트와 패널 양쪽에서 쓴다. 좌표는 로컬 미터(x=동, y=북). */
import type { MultiPolygon, Polygon } from 'geojson';
import type { BuildingFeature } from '@/core/scene/buildingGeometry';

type Ring = [number, number][] | number[][];

/** 신발끈 공식. 링 방향과 무관하게 양수. */
export function polygonArea(ring: Ring): number {
  let s = 0;
  for (let i = 0, n = ring.length - 1; i < n; i++) {
    const [x0, y0] = ring[i];
    const [x1, y1] = ring[i + 1];
    s += x0 * y1 - x1 * y0;
  }
  return Math.abs(s) / 2;
}

function outerRings(geom: Polygon | MultiPolygon): Ring[] {
  return geom.type === 'Polygon' ? [geom.coordinates[0]] : geom.coordinates.map((p) => p[0]);
}

/** 바닥면적(외곽 링 면적의 합, 구멍은 무시). */
export function footprintArea(geom: Polygon | MultiPolygon): number {
  return outerRings(geom).reduce((a, r) => a + polygonArea(r), 0);
}

/** 외곽 링 꼭짓점의 평균점(간단한 중심). */
export function footprintCentroid(geom: Polygon | MultiPolygon): [number, number] {
  let sx = 0, sy = 0, n = 0;
  for (const ring of outerRings(geom)) {
    for (let i = 0; i < ring.length - 1; i++) { sx += ring[i][0]; sy += ring[i][1]; n++; }
  }
  return n ? [sx / n, sy / n] : [0, 0];
}

export interface CatchmentSummary { count: number; floorArea: number; footprint: number }

/** center 에서 radius m 안(중심 기준)에 있는, 철거되지 않은 건물의 수·바닥면적·연면적(바닥면적×층수). */
export function summarizeCatchment(
  features: BuildingFeature[],
  demolished: string[],
  center: [number, number],
  radius: number,
): CatchmentSummary {
  const gone = new Set(demolished);
  let count = 0, floorArea = 0, footprint = 0;
  for (const f of features) {
    if (gone.has(f.properties.ufid)) continue;
    const [cx, cy] = footprintCentroid(f.geometry);
    if (Math.hypot(cx - center[0], cy - center[1]) > radius) continue;
    const area = footprintArea(f.geometry);
    count++;
    footprint += area;
    floorArea += area * Math.max(1, f.properties.floors || 1);
  }
  return { count, floorArea, footprint };
}
