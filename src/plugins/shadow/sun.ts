/** 태양 위치(suncalc) → three.js 방향 벡터(x=동, y=위, z=남). 밤이면 null. */
import * as SunCalc from 'suncalc';
import type { Vec3 } from '@/shared/types';

export function sunDirection(date: Date, lat: number, lon: number): Vec3 | null {
  // suncalc 2.x: 도(degree) 단위, 방위각은 북=0 시계방향
  const { azimuth, altitude } = SunCalc.getPosition(date, lat, lon);
  if (altitude <= 0) return null;
  const az = (azimuth * Math.PI) / 180;
  const alt = (altitude * Math.PI) / 180;
  const c = Math.cos(alt);
  const east = Math.sin(az) * c;
  const north = Math.cos(az) * c;
  return [east, Math.sin(alt), -north];
}

/** 'YYYY-MM-DD' + 소수 시각(14.5 = 14:30) → 한국 표준시 Date */
export function toDate(dateStr: string, hour: number): Date {
  const midnight = new Date(`${dateStr}T00:00:00+09:00`).getTime();
  return new Date(midnight + hour * 3600_000);
}

export function formatHour(h: number): string {
  const hh = Math.floor(h);
  const mm = Math.round((h - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}
