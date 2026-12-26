import { useSceneStore } from '@/core/store';
import type { BuildingFeature } from '@/core/scene/buildingGeometry';

/** 기존 건물 피처(로컬 좌표 footprint + height/baseZ/floors)와 철거 목록 */
export function useBuildings(): { features: BuildingFeature[]; demolished: string[] } {
  const data = useSceneStore((s) => s.data);
  const demolished = useSceneStore((s) => s.scene.demolished);
  return { features: (data?.buildings.features ?? []) as BuildingFeature[], demolished };
}
