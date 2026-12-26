/**
 * 등고선·표고점 → Delaunay TIN → 정규 격자 높이.
 * 각 삼각형을 격자 셀에 래스터라이즈(바리센트릭 보간)하고, 껍질 밖 셀은 최근접점 높이로 채운다.
 */
import { Delaunay } from 'd3-delaunay';
import type { Geometry, Position } from 'geojson';
import { sampleHeight, type TerrainGrid } from '../../src/shared/terrain';
import { eachGeometryCoord, type BBox } from './features';

export interface TerrainInput {
  contours: { coords: Position[]; z: number }[];
  spots: { x: number; y: number; z: number }[];
  bbox: BBox;
  res?: number;
}

export const MAX_CELLS = 4_000_000;
const DENSIFY_STEP = 2;

/** 폴리라인을 step 간격으로 조밀화한 점 목록. */
export function densify(coords: Position[], step: number): Position[] {
  const out: Position[] = [];
  for (let i = 0; i < coords.length; i++) {
    const [x0, y0] = coords[i];
    out.push([x0, y0]);
    if (i + 1 >= coords.length) break;
    const [x1, y1] = coords[i + 1];
    const len = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.floor(len / step);
    for (let k = 1; k < n; k++) {
      const t = (k * step) / len;
      out.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]);
    }
  }
  return out;
}

/** 셀 수 제한을 만족하는 해상도. */
export function fitResolution(bbox: BBox, res: number, maxCells = MAX_CELLS): number {
  let r = res;
  for (;;) {
    const cols = Math.ceil((bbox.maxX - bbox.minX) / r) + 1;
    const rows = Math.ceil((bbox.maxY - bbox.minY) / r) + 1;
    if (cols * rows <= maxCells) return r;
    r *= 1.5;
  }
}

export function buildTerrainGrid(input: TerrainInput): TerrainGrid {
  const { bbox } = input;
  const res = fitResolution(bbox, input.res ?? 2);
  if (res !== (input.res ?? 2)) console.warn(`지형 격자가 너무 커서 해상도를 ${res.toFixed(2)} m 로 키웠습니다.`);
  const cols = Math.ceil((bbox.maxX - bbox.minX) / res) + 1;
  const rows = Math.ceil((bbox.maxY - bbox.minY) / res) + 1;
  const heights = new Float32Array(cols * rows);

  const xs: number[] = [];
  const ys: number[] = [];
  const zs: number[] = [];
  for (const c of input.contours) {
    for (const [x, y] of densify(c.coords, DENSIFY_STEP)) {
      xs.push(x); ys.push(y); zs.push(c.z);
    }
  }
  for (const s of input.spots) { xs.push(s.x); ys.push(s.y); zs.push(s.z); }

  if (xs.length === 0) {
    return { originX: bbox.minX, originY: bbox.minY, cols, rows, res, heights, minZ: 0, maxZ: 0, flat: true };
  }

  const filled = new Uint8Array(cols * rows);
  const delaunay = new Delaunay(Float64Array.from(xs.flatMap((x, i) => [x, ys[i]])));
  const tri = delaunay.triangles;
  const toCol = (x: number) => (x - bbox.minX) / res;
  const toRow = (y: number) => (y - bbox.minY) / res;

  for (let t = 0; t < tri.length; t += 3) {
    const a = tri[t], b = tri[t + 1], c = tri[t + 2];
    const ax = toCol(xs[a]), ay = toRow(ys[a]);
    const bx = toCol(xs[b]), by = toRow(ys[b]);
    const cx = toCol(xs[c]), cy = toRow(ys[c]);
    const det = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (Math.abs(det) < 1e-12) continue;
    const c0 = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
    const c1 = Math.min(cols - 1, Math.ceil(Math.max(ax, bx, cx)));
    const r0 = Math.max(0, Math.floor(Math.min(ay, by, cy)));
    const r1 = Math.min(rows - 1, Math.ceil(Math.max(ay, by, cy)));
    for (let r = r0; r <= r1; r++) {
      for (let col = c0; col <= c1; col++) {
        const l1 = ((bx - col) * (cy - r) - (cx - col) * (by - r)) / det;
        const l2 = ((cx - col) * (ay - r) - (ax - col) * (cy - r)) / det;
        const l3 = 1 - l1 - l2;
        const eps = -1e-9;
        if (l1 >= eps && l2 >= eps && l3 >= eps) {
          heights[r * cols + col] = l1 * zs[a] + l2 * zs[b] + l3 * zs[c];
          filled[r * cols + col] = 1;
        }
      }
    }
  }

  // 껍질 밖(또는 퇴화 삼각형 때문에 비어 있는) 셀: 최근접점 높이
  let last = 0;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const i = r * cols + col;
      if (filled[i]) continue;
      last = delaunay.find(bbox.minX + col * res, bbox.minY + r * res, last);
      heights[i] = zs[last];
    }
  }

  let minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < heights.length; i++) {
    if (heights[i] < minZ) minZ = heights[i];
    if (heights[i] > maxZ) maxZ = heights[i];
  }
  return { originX: bbox.minX, originY: bbox.minY, cols, rows, res, heights, minZ, maxZ, flat: false };
}

/** footprint 모든 정점에서 샘플한 지형 높이의 최소값. */
export function baseZOf(geometry: Geometry, grid: TerrainGrid): number {
  let min = Infinity;
  eachGeometryCoord(geometry, ([x, y]) => {
    const h = sampleHeight(grid, x, y);
    if (h < min) min = h;
  });
  return Number.isFinite(min) ? min : 0;
}
