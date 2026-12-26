import { describe, expect, test } from 'vitest';
import type { Feature, Polygon } from 'geojson';
import { buildBuildingsGeometry, pickBuilding } from '../../src/core/scene/buildingGeometry';
import type { BuildingProps } from '../../src/shared/types';

const sq = (ufid: string, dx: number, hole = false): Feature<Polygon, BuildingProps> => ({
  type: 'Feature',
  geometry: {
    type: 'Polygon',
    coordinates: hole
      ? [[[dx, 0], [dx + 10, 0], [dx + 10, 10], [dx, 10], [dx, 0]], [[dx + 4, 4], [dx + 6, 4], [dx + 6, 6], [dx + 4, 6], [dx + 4, 4]]]
      : [[[dx, 0], [dx + 10, 0], [dx + 10, 10], [dx, 10], [dx, 0]]],
  },
  properties: { ufid, floors: 2, height: 7, baseZ: 1 },
});

describe('buildBuildingsGeometry', () => {
  test('철거된 건물은 빠지고, 남은 건물의 인덱스 구간으로 ufid 를 찾는다', () => {
    const { geometry, ranges } = buildBuildingsGeometry([sq('a', 0), sq('b', 20)], new Set(['a']));
    expect(ranges).toHaveLength(1);
    expect(ranges[0].ufid).toBe('b');
    expect(geometry.index).not.toBeNull();
    expect(pickBuilding(ranges, 0)).toBe('b');
    expect(pickBuilding(ranges, 10_000)).toBeNull();
  });

  test('구멍 있는 건물도 인덱스가 만들어진다', () => {
    const { geometry, ranges } = buildBuildingsGeometry([sq('h', 0, true)], new Set());
    expect(geometry.index!.count).toBe(32 * 3);
    expect(ranges[0]).toMatchObject({ ufid: 'h', start: 0, count: 32 * 3 });
  });

  test('faceIndex 로 두 번째 건물을 고른다', () => {
    const { ranges } = buildBuildingsGeometry([sq('a', 0), sq('b', 20)], new Set());
    const facesPerBuilding = ranges[0].count / 3;
    expect(pickBuilding(ranges, facesPerBuilding)).toBe('b');
    expect(pickBuilding(ranges, facesPerBuilding - 1)).toBe('a');
  });
});
