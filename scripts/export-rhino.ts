/**
 * public/data/ → public/data/context.obj (+ .mtl)  — Rhino에 Import해서 그 위에 설계한다.
 * 좌표는 웹과 동일한 Y-up(x=동, y=높이, z=-북). Rhino OBJ Import 기본 옵션(Y→Z 매핑)으로 Z-up이 된다.
 *
 *   npm run export-rhino [-- --data public/data --out public/data/context.obj]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Feature, Geometry, MultiPolygon, Polygon, Position } from 'geojson';
import { extrudeFootprint } from '../src/shared/extrude';
import { sampleHeight, type TerrainGrid } from '../src/shared/terrain';
import type { SiteManifest, BuildingProps } from '../src/shared/types';
import { writeObj, type ObjLine, type ObjPart } from './lib/obj-writer';
import { parseArgs, optString } from './lib/cli-args';

export function terrainToMesh(grid: TerrainGrid): ObjPart {
  const { cols, rows, res, originX, originY, heights } = grid;
  const positions = new Float32Array(cols * rows * 3);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = (r * cols + c) * 3;
      positions[i] = originX + c * res;
      positions[i + 1] = heights[r * cols + c];
      positions[i + 2] = -(originY + r * res);
    }
  }
  const indices = new Uint32Array((cols - 1) * (rows - 1) * 6);
  let k = 0;
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c, b = a + 1, d = a + cols, e = d + 1;
      // y축이 위이고 z=-N이므로, 위에서 봤을 때 반시계가 되도록
      indices[k++] = a; indices[k++] = b; indices[k++] = d;
      indices[k++] = b; indices[k++] = e; indices[k++] = d;
    }
  }
  return { name: 'terrain', material: 'terrain', positions, indices };
}

function outlines(f: Feature<Geometry>, grid: TerrainGrid, offset: number): Position[][] {
  const g = f.geometry;
  const rings: Position[][] =
    g.type === 'Polygon' ? g.coordinates : g.type === 'MultiPolygon' ? g.coordinates.flat() : g.type === 'MultiLineString' ? g.coordinates : g.type === 'LineString' ? [g.coordinates] : [];
  return rings.map((r) => r.map(([x, y]) => [x, sampleHeight(grid, x, y) + offset, -y]));
}

export function exportRhino(dataDir: string, outPath: string): { parts: number; lines: number; bytes: number } {
  const site = JSON.parse(readFileSync(join(dataDir, 'site.json'), 'utf-8')) as SiteManifest;
  const bin = readFileSync(join(dataDir, site.terrain.file));
  const heights = new Float32Array(bin.buffer, bin.byteOffset, bin.byteLength / 4);
  const grid: TerrainGrid = { ...site.terrain, heights };
  const load = (file: string) => JSON.parse(readFileSync(join(dataDir, file), 'utf-8')).features as Feature<Geometry, Record<string, unknown>>[];

  const parts: ObjPart[] = [terrainToMesh(grid)];
  for (const b of load(site.layers.buildings) as Feature<Polygon | MultiPolygon, BuildingProps>[]) {
    const m = extrudeFootprint(b.geometry, b.properties.baseZ, b.properties.height);
    parts.push({ name: `building_${b.properties.ufid || parts.length}`, material: 'building', ...m });
  }
  const lines: ObjLine[] = [];
  const addLines = (file: string, prefix: string, offset: number) => {
    load(file).forEach((f, i) => outlines(f, grid, offset).forEach((pts, j) => lines.push({ name: `${prefix}_${i}_${j}`, points: pts })));
  };
  addLines(site.layers.roads, 'road', 0.05);
  addLines(site.layers.water, 'water', 0.05);
  addLines(site.layers.parcels, 'parcel', 0.05);

  const mtlPath = outPath.replace(/\.obj$/i, '.mtl');
  const { obj, mtl } = writeObj(parts, lines, basename(mtlPath));
  writeFileSync(outPath, obj);
  writeFileSync(mtlPath, mtl);
  return { parts: parts.length, lines: lines.length, bytes: Buffer.byteLength(obj) };
}

function main() {
  const { options } = parseArgs(process.argv.slice(2));
  const dataDir = resolve(optString(options, 'data') ?? 'public/data');
  const outPath = resolve(optString(options, 'out') ?? join(dataDir, 'context.obj'));
  const r = exportRhino(dataDir, outPath);
  console.log(`메쉬 ${r.parts}개(지형 1 + 건물 ${r.parts - 1}), 선 ${r.lines}개, ${(r.bytes / 1024 / 1024).toFixed(1)} MB`);
  console.log(`→ ${outPath}\nRhino에서 File > Import 로 여세요 (단위 m, Y→Z 매핑 기본값). 자세한 건 docs/rhino-export.md`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (e) { console.error(`\n오류: ${e instanceof Error ? e.message : String(e)}`); process.exit(1); }
}
