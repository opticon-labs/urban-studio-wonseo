/**
 * 수치지도 SHP 폴더 → public/data/ (로컬 미터 좌표 GeoJSON + 지형 격자)
 *
 *   npm run import -- <폴더...> [--extra <폴더>] [--center 위도,경도|E,N] [--radius m] [--res 2] [--out public/data]
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Feature, Geometry, Position } from 'geojson';
import { readShapefile } from './lib/shp';
import { readDbf } from './lib/dbf';
import { parsePrj, toLatLon, parseCenter } from './lib/prj';
import { bboxOf, cropByRadius, dedupeByUfid, translateFeature } from './lib/features';
import { buildTerrainGrid, baseZOf } from './lib/terrain-build';
import { classifyFile, isParcelLayer, FLOOR_FIELDS, CONTOUR_Z_FIELDS, SPOT_Z_FIELDS, type LayerKey } from './layer-map';
import { FLOOR_HEIGHT, floorsToHeight } from '../src/shared/terrain';
import type { SiteManifest, LayerName } from '../src/shared/types';
import { parseArgs, mergeSplitPair, optNumber, optString } from './lib/cli-args';

export interface ImportOptions {
  folders: string[];
  extra?: string[];
  out?: string;
  center?: string;
  radius?: number;
  res?: number;
  log?: (msg: string) => void;
}

export interface ImportResult {
  site: SiteManifest;
  counts: Record<string, number>;
  outDir: string;
}

const MAX_FILE = 25 * 1024 * 1024;

type AnyFeature = Feature<Geometry, Record<string, unknown>>;

function findShp(folder: string): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.shp$/i.test(name)) out.push(p.replace(/\.shp$/i, ''));
    }
  };
  walk(folder);
  return out;
}

function pickNumber(props: Record<string, unknown>, keys: string[]): number | null {
  for (const k of keys) {
    const v = props[k];
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) return Number(v);
  }
  return null;
}

function lineParts(g: Geometry): Position[][] {
  if (g.type === 'LineString') return [g.coordinates];
  if (g.type === 'MultiLineString') return g.coordinates;
  return [];
}

export async function runImport(opts: ImportOptions): Promise<ImportResult> {
  const log = opts.log ?? ((m: string) => console.log(m));
  const outDir = resolve(opts.out ?? 'public/data');
  const folders = opts.folders.map((f) => resolve(f));
  for (const f of folders) if (!existsSync(f)) throw new Error(`폴더를 찾을 수 없습니다: ${f}`);

  // 1. 파일 수집·분류
  const bases = folders.flatMap(findShp);
  if (bases.length === 0) throw new Error(`입력 폴더에 .shp 파일이 없습니다: ${folders.join(', ')}`);
  const byLayer = new Map<LayerKey, string[]>();
  for (const b of bases) {
    const key = classifyFile(basename(b));
    if (key) byLayer.set(key, [...(byLayer.get(key) ?? []), b]);
  }
  const parcelBases = (opts.extra ?? []).map((f) => resolve(f)).flatMap(findShp).filter((b) => {
    const dbf = b + '.dbf';
    const fields = existsSync(dbf) ? readDbf(dbf).fields : [];
    return isParcelLayer(basename(b), fields);
  });

  // 2. 좌표계
  const prjPaths = [...bases, ...parcelBases].map((b) => b + '.prj').filter((p) => existsSync(p));
  const prjPath = prjPaths[0];
  if (!prjPath) throw new Error('.prj 파일이 없어 좌표계를 알 수 없습니다. 수치지도 폴더 전체(.shp/.shx/.dbf/.prj)를 압축 해제했는지 확인하세요.');
  const wkt = readFileSync(prjPath, 'utf-8').trim();
  const normPrj = (t: string) => t.replace(/\s+/g, '');
  const other = prjPaths.find((p) => normPrj(readFileSync(p, 'utf-8')) !== normPrj(wkt));
  if (other) {
    throw new Error(
      `입력 폴더들의 좌표계(.prj)가 서로 다릅니다: ${basename(prjPath)} vs ${other}. 재투영은 하지 않으므로 같은 원점(중부/서부/동부)의 자료만 함께 넣으세요.`,
    );
  }
  const prj = parsePrj(wkt);
  if (!prj.unitMeters) throw new Error(`좌표계가 미터 단위 투영이 아닙니다(.prj: ${basename(prjPath)}). 수치지도는 TM(중부/서부/동부원점) 좌표여야 합니다.`);

  // 3. 읽기 + 중복 제거
  const read = (key: LayerKey): AnyFeature[] =>
    dedupeByUfid((byLayer.get(key) ?? []).flatMap((b) => readShapefile(b) as AnyFeature[]));
  const raw: Record<LayerKey, AnyFeature[]> = {
    buildings: read('buildings'), roads: read('roads'), roadCenter: read('roadCenter'),
    water: read('water'), contours: read('contours'), spotHeights: read('spotHeights'),
  };
  const rawParcels = dedupeByUfid(parcelBases.flatMap((b) => readShapefile(b) as AnyFeature[]));
  for (const [k, v] of Object.entries(raw)) log(`  ${k}: ${v.length}개`);

  // 4. 원점·평행이동·크롭
  const everything = [...Object.values(raw).flat(), ...rawParcels];
  const rawBbox = bboxOf(everything);
  const center = opts.center ? parseCenter(opts.center, wkt) : { E: (rawBbox.minX + rawBbox.maxX) / 2, N: (rawBbox.minY + rawBbox.maxY) / 2 };
  if (opts.center && everything.length > 0) {
    const pad = 5000; // 데이터 범위에서 5 km 넘게 벗어나면 입력 실수로 본다
    if (center.E < rawBbox.minX - pad || center.E > rawBbox.maxX + pad || center.N < rawBbox.minY - pad || center.N > rawBbox.maxY + pad) {
      const sw = toLatLon(wkt, rawBbox.minX, rawBbox.minY), ne = toLatLon(wkt, rawBbox.maxX, rawBbox.maxY);
      throw new Error(
        `--center 가 데이터 범위 밖입니다 (위도,경도 순서인지 확인하세요: "${opts.center}"). ` +
          `데이터 범위: 위도 ${sw.lat.toFixed(4)}~${ne.lat.toFixed(4)}, 경도 ${sw.lon.toFixed(4)}~${ne.lon.toFixed(4)}`,
      );
    }
  }
  const E0 = Math.round(center.E), N0 = Math.round(center.N);
  const shift = (fs: AnyFeature[]) => {
    const moved = fs.map((f) => translateFeature(f, E0, N0));
    return opts.radius ? cropByRadius(moved, opts.radius) : moved;
  };
  const local = {
    buildings: shift(raw.buildings), roads: shift(raw.roads), water: shift(raw.water),
    contours: shift(raw.contours), spotHeights: shift(raw.spotHeights), parcels: shift(rawParcels),
  };
  const warnings: string[] = [];
  if (local.buildings.length === 0) warnings.push('건물 레이어(N3A_B001*)가 없거나 범위 안에 건물이 없습니다.');
  if (local.roads.length === 0) warnings.push('도로경계 레이어(N3A_A001*)가 없습니다.');
  if (rawParcels.length === 0 && (opts.extra ?? []).length > 0) warnings.push('--extra 폴더에서 필지 레이어를 찾지 못했습니다.');

  // 5. 지형
  const all = [...local.buildings, ...local.roads, ...local.water, ...local.contours, ...local.spotHeights, ...local.parcels];
  const bbox = all.length ? bboxOf(all) : { minX: -100, minY: -100, maxX: 100, maxY: 100 };
  if (opts.radius) {
    bbox.minX = Math.max(bbox.minX, -opts.radius); bbox.maxX = Math.min(bbox.maxX, opts.radius);
    bbox.minY = Math.max(bbox.minY, -opts.radius); bbox.maxY = Math.min(bbox.maxY, opts.radius);
  }
  const contours = local.contours.flatMap((f) => {
    const z = pickNumber(f.properties, CONTOUR_Z_FIELDS);
    return z === null ? [] : lineParts(f.geometry).map((coords) => ({ coords, z }));
  });
  const spots = local.spotHeights.flatMap((f) => {
    const z = pickNumber(f.properties, SPOT_Z_FIELDS);
    if (z === null || f.geometry.type !== 'Point') return [];
    const [x, y] = f.geometry.coordinates;
    return [{ x, y, z }];
  });
  const grid = buildTerrainGrid({ contours, spots, bbox, res: opts.res ?? 2 });
  if (grid.flat) warnings.push('등고선(N3L_F001*)·표고점(N3P_F002*)이 없어 지형을 평지로 만들었습니다.');

  // 6. 건물 속성
  const buildings = local.buildings.map((f) => {
    const floors = Math.max(1, pickNumber(f.properties, FLOOR_FIELDS) ?? 1);
    return {
      ...f,
      properties: {
        ...f.properties,
        ufid: String(f.properties.UFID ?? ''),
        floors,
        height: floorsToHeight(floors),
        baseZ: Math.round(baseZOf(f.geometry, grid) * 100) / 100,
      },
    };
  });
  const withUfid = (fs: AnyFeature[]) => fs.map((f) => ({ ...f, properties: { ...f.properties, ufid: String(f.properties.UFID ?? '') } }));
  const contourFeatures = local.contours.map((f) => ({ ...f, properties: { ...f.properties, z: pickNumber(f.properties, CONTOUR_Z_FIELDS) } }));

  // 7. 쓰기
  mkdirSync(outDir, { recursive: true });
  const layers: Record<LayerName, string> = {
    buildings: 'buildings.json', roads: 'roads.json', water: 'water.json', parcels: 'parcels.json', contours: 'contours.json',
  };
  const collections: Record<LayerName, AnyFeature[]> = {
    buildings, roads: withUfid(local.roads), water: withUfid(local.water), parcels: withUfid(local.parcels), contours: contourFeatures,
  };
  const counts: Record<string, number> = {};
  for (const [name, file] of Object.entries(layers) as [LayerName, string][]) {
    const fc = { type: 'FeatureCollection', features: collections[name] };
    const text = JSON.stringify(fc);
    writeFileSync(join(outDir, file), text);
    counts[name] = collections[name].length;
    if (Buffer.byteLength(text) > MAX_FILE) warnings.push(`${file} 이 25 MiB 를 넘습니다. --radius 로 범위를 줄이세요.`);
  }
  writeFileSync(join(outDir, 'terrain.bin'), Buffer.from(grid.heights.buffer, grid.heights.byteOffset, grid.heights.byteLength));
  if (grid.heights.byteLength > MAX_FILE) warnings.push('terrain.bin 이 25 MiB 를 넘습니다. --res 를 키우세요.');

  const { lat, lon } = toLatLon(wkt, E0, N0);
  const site: SiteManifest = {
    version: 1,
    generatedAt: new Date().toISOString(),
    sources: [...folders, ...(opts.extra ?? [])].map((f) => basename(f)),
    crs: { wkt },
    origin: { E: E0, N: N0, lat, lon },
    bbox,
    floorHeight: FLOOR_HEIGHT,
    terrain: {
      file: 'terrain.bin', originX: grid.originX, originY: grid.originY, cols: grid.cols, rows: grid.rows,
      res: grid.res, minZ: grid.minZ, maxZ: grid.maxZ, flat: grid.flat,
    },
    layers,
    counts,
    warnings,
  };
  writeFileSync(join(outDir, 'site.json'), JSON.stringify(site, null, 2));

  log(`\n원점: E ${E0}, N ${N0} (위도 ${lat.toFixed(5)}, 경도 ${lon.toFixed(5)})`);
  log(`지형: ${grid.cols}×${grid.rows} @ ${grid.res} m, 높이 ${grid.minZ.toFixed(1)}~${grid.maxZ.toFixed(1)} m${grid.flat ? ' (평지)' : ''}`);
  for (const [k, v] of Object.entries(counts)) log(`  ${k}: ${v}개`);
  for (const w of warnings) log(`⚠ ${w}`);
  log(`→ ${outDir}`);
  return { site, counts, outDir };
}

async function main() {
  const parsed = parseArgs(process.argv.slice(2));
  mergeSplitPair(parsed, 'center');
  const { positional, options } = parsed;
  if (positional.length === 0 || options.help) {
    console.log('사용법: npm run import -- <수치지도 폴더...> [--extra <폴더>] [--center 위도,경도] [--radius 800] [--res 2] [--out public/data]');
    process.exit(positional.length === 0 ? 1 : 0);
  }
  const extra = optString(options, 'extra');
  await runImport({
    folders: positional,
    extra: extra ? [extra] : [],
    out: optString(options, 'out'),
    center: optString(options, 'center'),
    radius: optNumber(options, 'radius'),
    res: optNumber(options, 'res'),
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e: unknown) => {
    console.error(`\n오류: ${e instanceof Error ? e.message : String(e)}`);
    process.exit(1);
  });
}
