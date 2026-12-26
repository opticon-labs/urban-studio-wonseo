/** 모든 건물을 하나의 BufferGeometry 로 합치고, 인덱스 구간으로 건물을 역조회한다. */
import { BufferAttribute, BufferGeometry } from 'three';
import type { Feature, MultiPolygon, Polygon } from 'geojson';
import { extrudeFootprint } from '@/shared/extrude';
import type { BuildingProps } from '@/shared/types';

export interface BuildingRange { ufid: string; start: number; count: number }

export type BuildingFeature = Feature<Polygon | MultiPolygon, BuildingProps>;

export function buildBuildingsGeometry(
  features: BuildingFeature[],
  demolished: Set<string>,
): { geometry: BufferGeometry; ranges: BuildingRange[] } {
  const meshes = features
    .filter((f) => !demolished.has(f.properties.ufid))
    .map((f) => ({ ufid: f.properties.ufid, mesh: extrudeFootprint(f.geometry, f.properties.baseZ, f.properties.height) }));

  const vCount = meshes.reduce((n, m) => n + m.mesh.positions.length, 0);
  const iCount = meshes.reduce((n, m) => n + m.mesh.indices.length, 0);
  const positions = new Float32Array(vCount);
  const indices = new Uint32Array(iCount);
  const ranges: BuildingRange[] = [];
  let vOff = 0, iOff = 0;
  for (const { ufid, mesh } of meshes) {
    positions.set(mesh.positions, vOff);
    const base = vOff / 3;
    for (let i = 0; i < mesh.indices.length; i++) indices[iOff + i] = mesh.indices[i] + base;
    ranges.push({ ufid, start: iOff, count: mesh.indices.length });
    vOff += mesh.positions.length;
    iOff += mesh.indices.length;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setIndex(new BufferAttribute(indices, 1));
  geometry.computeVertexNormals();
  return { geometry, ranges };
}

/** raycast 의 faceIndex → ufid. 이진 탐색. */
export function pickBuilding(ranges: BuildingRange[], faceIndex: number): string | null {
  const idx = faceIndex * 3;
  let lo = 0, hi = ranges.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const r = ranges[mid];
    if (idx < r.start) hi = mid - 1;
    else if (idx >= r.start + r.count) lo = mid + 1;
    else return r.ufid;
  }
  return null;
}
