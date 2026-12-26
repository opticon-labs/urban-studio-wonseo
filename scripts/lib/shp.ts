/**
 * ESRI Shapefile(.shp) 파서. Point/Polyline/Polygon(+Z/M 변형)만 지원하며
 * 결과를 GeoJSON 지오메트리로 돌려준다. 좌표는 파일의 원 좌표계 그대로다.
 */
import { readFileSync, existsSync } from 'node:fs';
import type { Feature, Geometry, MultiLineString, MultiPolygon, Point, Position } from 'geojson';
import { readDbf, type DbfRecord } from './dbf';

export interface ShpResult {
  shapeType: number;
  geometries: (Geometry | null)[];
}

const POINT = new Set([1, 11, 21]);
const POLYLINE = new Set([3, 13, 23]);
const POLYGON = new Set([5, 15, 25]);

/** 링의 부호 있는 면적. 양수 = 반시계(CCW). */
export function signedArea(ring: Position[]): number {
  let a = 0;
  for (let i = 0, n = ring.length; i < n; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[(i + 1) % n];
    a += x1 * y2 - x2 * y1;
  }
  return a / 2;
}

function pointInRing(pt: Position, ring: Position[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const cross = yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi;
    if (cross) inside = !inside;
  }
  return inside;
}

/** Shapefile 규약: 시계방향 링 = 외곽, 반시계 = 구멍. 구멍은 자신을 포함하는 외곽에 붙인다. */
export function ringsToMultiPolygon(rings: Position[][]): MultiPolygon {
  const outers: Position[][][] = [];
  const holes: Position[][] = [];
  for (const r of rings) {
    if (r.length < 4) continue;
    if (signedArea(r) < 0) outers.push([r]);
    else holes.push(r);
  }
  if (outers.length === 0 && holes.length > 0) {
    // 방향이 뒤집힌 파일: 전부 외곽으로 취급
    return { type: 'MultiPolygon', coordinates: holes.map((h) => [h]) };
  }
  for (const h of holes) {
    const probe = h[0];
    const owner = outers.find((o) => pointInRing(probe, o[0])) ?? outers[0];
    owner?.push(h);
  }
  return { type: 'MultiPolygon', coordinates: outers };
}

function readParts(buf: Buffer, off: number): { parts: Position[][]; next: number } {
  // off는 레코드 내용의 시작(shape type 이후 bbox 32B 건너뜀)
  const numParts = buf.readInt32LE(off + 32);
  const numPoints = buf.readInt32LE(off + 36);
  let p = off + 40;
  const partIdx: number[] = [];
  for (let i = 0; i < numParts; i++, p += 4) partIdx.push(buf.readInt32LE(p));
  const points: Position[] = [];
  for (let i = 0; i < numPoints; i++, p += 16) points.push([buf.readDoubleLE(p), buf.readDoubleLE(p + 8)]);
  const parts: Position[][] = [];
  for (let i = 0; i < numParts; i++) {
    const s = partIdx[i];
    const e = i + 1 < numParts ? partIdx[i + 1] : numPoints;
    parts.push(points.slice(s, e));
  }
  return { parts, next: p };
}

export function parseShp(buf: Buffer): ShpResult {
  const shapeType = buf.readInt32LE(32);
  const geometries: (Geometry | null)[] = [];
  let off = 100;
  while (off + 8 <= buf.length) {
    const contentLen = buf.readInt32BE(off + 4) * 2; // 16비트 워드 단위
    const start = off + 8;
    const type = buf.readInt32LE(start);
    if (type === 0) geometries.push(null);
    else if (POINT.has(type)) {
      const pt: Point = { type: 'Point', coordinates: [buf.readDoubleLE(start + 4), buf.readDoubleLE(start + 12)] };
      geometries.push(pt);
    } else if (POLYLINE.has(type)) {
      const { parts } = readParts(buf, start + 4);
      const g: MultiLineString = { type: 'MultiLineString', coordinates: parts };
      geometries.push(g);
    } else if (POLYGON.has(type)) {
      const { parts } = readParts(buf, start + 4);
      geometries.push(ringsToMultiPolygon(parts));
    } else {
      throw new Error(`지원하지 않는 shape type ${type} (MultiPatch 등)`);
    }
    off = start + contentLen;
  }
  return { shapeType, geometries };
}

export function readShp(path: string): ShpResult {
  return parseShp(readFileSync(path));
}

/** basePath = 확장자 없는 경로. .shp + .dbf 를 합쳐 Feature 배열로. */
export function readShapefile(basePath: string): Feature<Geometry, DbfRecord>[] {
  const shp = readShp(basePath + '.shp');
  const dbfPath = basePath + '.dbf';
  const records = existsSync(dbfPath) ? readDbf(dbfPath).records : [];
  const out: Feature<Geometry, DbfRecord>[] = [];
  shp.geometries.forEach((g, i) => {
    if (!g) return;
    out.push({ type: 'Feature', geometry: g, properties: records[i] ?? {} });
  });
  return out;
}
