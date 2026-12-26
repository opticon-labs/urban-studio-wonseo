/**
 * footprint(로컬 좌표 Polygon/MultiPolygon) → 압출 메쉬(three.js 좌표: x=E, y=높이, z=-N).
 * 바닥·천장은 earcut 삼각분할(구멍 지원), 옆면은 링의 각 변마다 사각형 2개.
 * 스크립트(OBJ 내보내기)와 앱(건물 렌더)이 함께 쓴다.
 */
import { ShapeUtils, Vector2 } from 'three';
import type { MultiPolygon, Polygon, Position } from 'geojson';

export interface ExtrudedMesh {
  positions: Float32Array;
  indices: Uint32Array;
}

function closedRing(ring: Position[]): Position[] {
  const [x0, y0] = ring[0];
  const [xn, yn] = ring[ring.length - 1];
  return x0 === xn && y0 === yn ? ring.slice(0, -1) : ring;
}

function signedArea(ring: Position[]): number {
  let a = 0;
  for (let i = 0, n = ring.length; i < n; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[(i + 1) % n];
    a += x1 * y2 - x2 * y1;
  }
  return a / 2;
}

/** 외곽은 반시계, 구멍은 시계방향으로 맞춘다(수치지도는 반대로 들어온다). 옆면 법선이 바깥을 향하게 하기 위함. */
function orient(ring: Position[], ccw: boolean): Position[] {
  return signedArea(ring) > 0 === ccw ? ring : [...ring].reverse();
}

function extrudePolygon(rings: Position[][], baseZ: number, height: number, positions: number[], indices: number[]) {
  const outer = orient(closedRing(rings[0]), true);
  const holes = rings.slice(1).map((r) => orient(closedRing(r), false));
  if (outer.length < 3) return;
  const top = baseZ + height;
  const toV2 = (r: Position[]) => r.map(([x, y]) => new Vector2(x, y));
  const tris = ShapeUtils.triangulateShape(toV2(outer), holes.map(toV2));
  const flat = [outer, ...holes].flat();
  const base = positions.length / 3;
  // 바닥 정점(base..) 그 다음 천장 정점
  for (const [x, y] of flat) positions.push(x, baseZ, -y);
  for (const [x, y] of flat) positions.push(x, top, -y);
  const n = flat.length;
  for (const [a, b, c] of tris) {
    indices.push(base + a, base + c, base + b); // 바닥: 아래를 향하게
    indices.push(base + n + a, base + n + b, base + n + c); // 천장
  }
  // 옆면
  let offset = 0;
  for (const ring of [outer, ...holes]) {
    const len = ring.length;
    for (let i = 0; i < len; i++) {
      const i0 = base + offset + i;
      const i1 = base + offset + ((i + 1) % len);
      indices.push(i0, i1, i0 + n);
      indices.push(i1, i1 + n, i0 + n);
    }
    offset += len;
  }
}

export function extrudeFootprint(geometry: Polygon | MultiPolygon, baseZ: number, height: number): ExtrudedMesh {
  const positions: number[] = [];
  const indices: number[] = [];
  const polys = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  for (const rings of polys) extrudePolygon(rings, baseZ, height, positions, indices);
  return { positions: Float32Array.from(positions), indices: Uint32Array.from(indices) };
}
