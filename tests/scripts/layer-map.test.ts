import { describe, expect, test } from 'vitest';
import { classifyFile, isParcelLayer } from '../../scripts/layer-map';

describe('classifyFile', () => {
  test.each([
    ['N3A_B0010000.shp', 'buildings'],
    ['N3A_A0010000.shp', 'roads'],
    ['N3L_A0020000.shp', 'roadCenter'],
    ['N3A_E0010001.shp', 'water'],
    ['N3A_E0032111.shp', 'water'],
    ['N3A_E0052114.shp', 'water'],
    ['n3l_f0010000.shp', 'contours'],
    ['N3P_F0020000.shp', 'spotHeights'],
    ['N1A_B0010000.shp', 'buildings'], // 1:1,000 축척 접두어
    ['N5L_F0010000.shp', 'contours'], // 1:25,000
  ])('%s → %s', (name, key) => {
    expect(classifyFile(name)).toBe(key);
  });

  test('관심 없는 레이어는 null', () => {
    expect(classifyFile('N3L_B0020000.shp')).toBeNull();
    expect(classifyFile('N3A_A0033320.shp')).toBeNull();
  });
});

describe('isParcelLayer', () => {
  test('연속지적도 파일명/필드를 인식한다', () => {
    expect(isParcelLayer('LSMD_CONT_LDREG_11.shp', [])).toBe(true);
    expect(isParcelLayer('서울_지적.shp', [])).toBe(true);
    expect(isParcelLayer('x.shp', ['PNU', 'JIBUN'])).toBe(true);
    expect(isParcelLayer('x.shp', ['UFID'])).toBe(false);
  });
});
