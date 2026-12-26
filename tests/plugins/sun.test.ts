import { describe, expect, test } from 'vitest';
import { sunDirection, toDate } from '../../src/plugins/shadow/sun';

const SEOUL = { lat: 37.56, lon: 127.04 };

describe('sunDirection', () => {
  test('하지 정오 무렵 서울: 태양이 거의 천정, 약간 남쪽(z>0 방향)', () => {
    const d = sunDirection(new Date('2027-06-21T12:30:00+09:00'), SEOUL.lat, SEOUL.lon)!;
    expect(d).not.toBeNull();
    expect(d[1]).toBeGreaterThan(0.9);
    // three 좌표: -z 가 북. 정오의 태양은 남쪽 하늘 → 방향 벡터 z > 0
    expect(d[2]).toBeGreaterThan(0);
    expect(Math.hypot(...d)).toBeCloseTo(1, 5);
  });

  test('오전엔 동쪽(x>0), 오후엔 서쪽(x<0)', () => {
    expect(sunDirection(new Date('2027-06-21T08:00:00+09:00'), SEOUL.lat, SEOUL.lon)![0]).toBeGreaterThan(0);
    expect(sunDirection(new Date('2027-06-21T17:00:00+09:00'), SEOUL.lat, SEOUL.lon)![0]).toBeLessThan(0);
  });

  test('자정엔 null(밤)', () => {
    expect(sunDirection(new Date('2027-06-21T00:00:00+09:00'), SEOUL.lat, SEOUL.lon)).toBeNull();
  });

  test('toDate 는 날짜 문자열 + 소수 시각을 KST Date 로 만든다', () => {
    const d = toDate('2027-06-21', 14.5);
    expect(d.toISOString()).toBe('2027-06-21T05:30:00.000Z');
  });
});
