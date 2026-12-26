import { afterEach, describe, expect, test } from 'vitest';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runImport } from '../../scripts/import-site';
import type { SiteManifest } from '../../src/shared/types';

const FIX = 'tests/fixtures/shp';
const tmps: string[] = [];
const mk = () => { const d = mkdtempSync(join(tmpdir(), 'uss-')); tmps.push(d); return d; };
afterEach(() => { for (const d of tmps.splice(0)) rmSync(d, { recursive: true, force: true }); });

describe('runImport', () => {
  test('픽스처 폴더를 변환하면 site.json·레이어·terrain.bin이 생긴다', async () => {
    const out = mk();
    const result = await runImport({ folders: [FIX], out, radius: 1500, log: () => {} });
    const site = JSON.parse(readFileSync(join(out, 'site.json'), 'utf-8')) as SiteManifest;
    expect(site.version).toBe(1);
    expect(site.origin.lat).toBeGreaterThan(37.5);
    expect(site.origin.lat).toBeLessThan(37.65);
    const water = JSON.parse(readFileSync(join(out, 'water.json'), 'utf-8'));
    expect(water.features.length).toBeGreaterThan(0);
    const buildings = JSON.parse(readFileSync(join(out, 'buildings.json'), 'utf-8'));
    expect(buildings.features).toHaveLength(0);
    expect(site.warnings.some((w) => w.includes('건물'))).toBe(true);
    expect(statSync(join(out, 'terrain.bin')).size).toBe(site.terrain.cols * site.terrain.rows * 4);
    expect(site.terrain.flat).toBe(false); // 표고점이 있다
    expect(existsSync(join(out, 'contours.json'))).toBe(true);
    expect(result.counts.water).toBe(water.features.length);
  });

  test('--radius 로 자르면 범위 밖 피처가 빠지고 격자도 작아진다', async () => {
    const out = mk();
    const r = await runImport({ folders: [FIX], out, radius: 300, log: () => {} });
    expect(r.counts.water).toBe(0); // 픽스처의 하천은 중심에서 300 m 밖에 있다
    expect(r.site.terrain.cols * r.site.terrain.res).toBeLessThanOrEqual(600 + 2 * r.site.terrain.res);
  });

  test('.prj가 없으면 한국어 오류', async () => {
    const src = mk();
    for (const ext of ['shp', 'dbf', 'shx']) copyFileSync(join(FIX, `N3P_F0020000.${ext}`), join(src, `N3P_F0020000.${ext}`));
    await expect(runImport({ folders: [src], out: mk() })).rejects.toThrow(/\.prj/);
  });

  test('도 단위 좌표계면 미터 오류', async () => {
    const src = mk();
    for (const ext of ['shp', 'dbf', 'shx']) copyFileSync(join(FIX, `N3P_F0020000.${ext}`), join(src, `N3P_F0020000.${ext}`));
    writeFileSync(join(src, 'N3P_F0020000.prj'), 'GEOGCS["WGS 84",DATUM["WGS_1984",SPHEROID["WGS 84",6378137,298.257223563]],PRIMEM["Greenwich",0],UNIT["Degree",0.0174532925199433]]');
    await expect(runImport({ folders: [src], out: mk() })).rejects.toThrow(/미터/);
  });

  test('--center 를 경도,위도 순서로 주면 범위 밖 오류(순서 안내 포함)', async () => {
    await expect(runImport({ folders: [FIX], out: mk(), center: '127.0375,37.5625', radius: 800, log: () => {} })).rejects.toThrow(/순서/);
  });

  test('입력 폴더들의 .prj 가 서로 다르면 오류', async () => {
    const other = mk();
    for (const ext of ['shp', 'dbf', 'shx', 'prj']) copyFileSync(join(FIX, `N3P_F0020000.${ext}`), join(other, `N3P_F0020000.${ext}`));
    const wkt = readFileSync(join(other, 'N3P_F0020000.prj'), 'utf-8');
    writeFileSync(join(other, 'N3P_F0020000.prj'), wkt.replace('false_northing",600000', 'false_northing",500000'));
    await expect(runImport({ folders: [FIX, other], out: mk(), log: () => {} })).rejects.toThrow(/좌표계.*다릅니다/);
  });

  test('shp가 하나도 없으면 오류', async () => {
    const src = mk();
    mkdirSync(join(src, 'empty'));
    await expect(runImport({ folders: [src], out: mk() })).rejects.toThrow(/shp/i);
  });
});
