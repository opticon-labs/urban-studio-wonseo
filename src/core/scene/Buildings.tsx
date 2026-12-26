import { useMemo } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { useSceneStore, visibleDemolished } from '@/core/store';
import { buildBuildingsGeometry, pickBuilding, type BuildingFeature } from './buildingGeometry';
import { isClick } from './Terrain';

export const BUILDING_COLOR = '#d8d4cc';

/** 기존 건물. 클릭하면 선택(selectedBuilding) → 정보 패널에서 철거 가능. */
export function Buildings() {
  const data = useSceneStore((s) => s.data);
  const demolishedList = useSceneStore((s) => s.scene.demolished);
  const compareBefore = useSceneStore((s) => s.compareBefore);
  const visible = useSceneStore((s) => s.layerVisible.buildings);
  const selectBuilding = useSceneStore((s) => s.selectBuilding);

  const built = useMemo(() => {
    if (!data) return null;
    const demolished = visibleDemolished({ scene: { demolished: demolishedList } as never, compareBefore });
    return buildBuildingsGeometry(data.buildings.features as BuildingFeature[], demolished);
  }, [data, demolishedList, compareBefore]);

  if (!built || !visible) return null;

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.faceIndex === undefined || e.faceIndex === null || !isClick(e)) return;
    e.stopPropagation();
    selectBuilding(pickBuilding(built.ranges, e.faceIndex));
  };

  return (
    <mesh geometry={built.geometry} castShadow receiveShadow onClick={onClick}>
      <meshStandardMaterial color={BUILDING_COLOR} roughness={0.9} metalness={0} flatShading />
    </mesh>
  );
}
