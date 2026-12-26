import { describe, expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { parsePrj, toLatLon, fromLatLon, parseCenter } from '../../scripts/lib/prj';

const WKT = readFileSync('tests/fixtures/shp/N3A_E0010001.prj', 'utf-8');

describe('prj', () => {
  test('중부원점 TM 좌표를 위경도로 바꾼다', () => {
    const { lat, lon } = toLatLon(WKT, 203313, 551441);
    expect(lat).toBeGreaterThan(37.5);
    expect(lat).toBeLessThan(37.65);
    expect(lon).toBeGreaterThan(127.0);
    expect(lon).toBeLessThan(127.1);
  });

  test('위경도→TM 왕복 오차가 1cm 미만', () => {
    const { lat, lon } = toLatLon(WKT, 203313, 551441);
    const { E, N } = fromLatLon(WKT, lat, lon);
    expect(Math.abs(E - 203313)).toBeLessThan(0.01);
    expect(Math.abs(N - 551441)).toBeLessThan(0.01);
  });

  test('미터 단위 투영이면 unitMeters=true, 도 단위면 false', () => {
    expect(parsePrj(WKT).unitMeters).toBe(true);
    const geo = 'GEOGCS["WGS 84",DATUM["WGS_1984",SPHEROID["WGS 84",6378137,298.257223563]],PRIMEM["Greenwich",0],UNIT["Degree",0.0174532925199433]]';
    expect(parsePrj(geo).unitMeters).toBe(false);
  });

  test('parseCenter: 위경도와 TM을 구분한다', () => {
    const a = parseCenter('37.56,127.04', WKT);
    expect(Math.abs(a.E - 203313)).toBeLessThan(1000);
    expect(Math.abs(a.N - 551441)).toBeLessThan(1000);
    const b = parseCenter('203313,551441', WKT);
    expect(b).toEqual({ E: 203313, N: 551441 });
    expect(() => parseCenter('abc', WKT)).toThrow();
    expect(() => parseCenter('37.5,', WKT)).toThrow(/형식/);
    expect(() => parseCenter(',127.0', WKT)).toThrow(/형식/);
  });
});
