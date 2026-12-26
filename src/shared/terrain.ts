/**
 * 지형 높이 격자. 변환 스크립트(생성)와 앱(샘플링)이 함께 쓰는 순수 모듈.
 * 좌표는 로컬 미터(x=동, y=북). heights는 row-major, row=0 이 originY.
 */
export interface TerrainGrid {
  originX: number;
  originY: number;
  cols: number;
  rows: number;
  res: number;
  heights: Float32Array;
  minZ: number;
  maxZ: number;
  flat: boolean;
}

/** 기준 층고(m). 수치지도 층수 × 이 값 = 건물 높이. */
export const FLOOR_HEIGHT = 3.5;

export function floorsToHeight(floors: number | null | undefined): number {
  return Math.max(1, floors || 1) * FLOOR_HEIGHT;
}

/** 쌍선형 보간. 격자 밖은 가장자리 값으로 클램프한다. */
export function sampleHeight(grid: TerrainGrid, x: number, y: number): number {
  const { originX, originY, cols, rows, res, heights } = grid;
  if (cols === 0 || rows === 0) return 0;
  const fx = Math.min(Math.max((x - originX) / res, 0), cols - 1);
  const fy = Math.min(Math.max((y - originY) / res, 0), rows - 1);
  const c0 = Math.floor(fx);
  const r0 = Math.floor(fy);
  const c1 = Math.min(c0 + 1, cols - 1);
  const r1 = Math.min(r0 + 1, rows - 1);
  const tx = fx - c0;
  const ty = fy - r0;
  const h00 = heights[r0 * cols + c0];
  const h10 = heights[r0 * cols + c1];
  const h01 = heights[r1 * cols + c0];
  const h11 = heights[r1 * cols + c1];
  const top = h00 + (h10 - h00) * tx;
  const bottom = h01 + (h11 - h01) * tx;
  return top + (bottom - top) * ty;
}
