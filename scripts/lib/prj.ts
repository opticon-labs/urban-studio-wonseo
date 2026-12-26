/** .prj(WKT) 처리. proj4가 WKT를 직접 읽으므로 EPSG 코드를 알 필요가 없다. */
import proj4 from 'proj4';

export function parsePrj(wkt: string): { wkt: string; unitMeters: boolean } {
  const projected = /PROJECTION\[/i.test(wkt);
  const meters = /UNIT\[\s*"met(er|re)s?"/i.test(wkt);
  return { wkt, unitMeters: projected && meters };
}

export function toLatLon(wkt: string, E: number, N: number): { lat: number; lon: number } {
  const [lon, lat] = proj4(wkt, 'EPSG:4326').forward([E, N]);
  return { lat, lon };
}

export function fromLatLon(wkt: string, lat: number, lon: number): { E: number; N: number } {
  const [E, N] = proj4('EPSG:4326', wkt).forward([lon, lat]);
  return { E, N };
}

/** "a,b" — |a|<=90 && |b|<=180 이면 위도,경도로, 아니면 TM E,N 으로 해석한다. */
export function parseCenter(arg: string, wkt: string): { E: number; N: number } {
  const raw = arg.split(',').map((s) => s.trim());
  const parts = raw.map((s) => Number(s));
  if (raw.length !== 2 || raw.some((s) => s === '') || parts.some((n) => !Number.isFinite(n))) {
    throw new Error(`--center 형식이 잘못되었습니다: "${arg}" (예: 37.56,127.04 또는 203313,551441 — 쉼표 뒤에 공백이 있으면 따옴표로 감싸세요)`);
  }
  const [a, b] = parts;
  if (Math.abs(a) <= 90 && Math.abs(b) <= 180) return fromLatLon(wkt, a, b);
  return { E: a, N: b };
}
