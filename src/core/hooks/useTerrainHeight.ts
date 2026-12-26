import { useCallback } from 'react';
import { useSceneStore } from '@/core/store';
import { sampleHeight } from '@/shared/terrain';

/** three 좌표 (x, z) → 지형 높이 y. 지형이 없으면 0. */
export function useTerrainHeight(): (x: number, z: number) => number {
  const terrain = useSceneStore((s) => s.terrain);
  return useCallback((x: number, z: number) => (terrain ? sampleHeight(terrain, x, -z) : 0), [terrain]);
}
