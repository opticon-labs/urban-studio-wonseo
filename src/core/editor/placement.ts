/** GLB 드롭 시 초기 위치 결정과 "지면에 놓기" 계산. 순수 함수. */
import type { Box3 } from 'three';
import type { BBox, PlacedModel, Vec3 } from '@/shared/types';

export type PlacementMode = 'asIs' | 'camera';

export function decidePlacement(
  mode: PlacementMode,
  bounds: Box3,
  cameraTarget: Vec3,
  terrainHeightAt: (x: number, z: number) => number,
  siteBbox: BBox,
): { position: Vec3; warning?: string } {
  if (mode === 'camera') {
    const [x, , z] = cameraTarget;
    const ground = terrainHeightAt(x, z);
    return { position: [x, ground - bounds.min.y, z] };
  }
  const cx = (bounds.min.x + bounds.max.x) / 2;
  const cz = (bounds.min.z + bounds.max.z) / 2;
  // three z = -북 → 로컬 y = -z
  const inside = cx >= siteBbox.minX && cx <= siteBbox.maxX && -cz >= siteBbox.minY && -cz <= siteBbox.maxY;
  return inside
    ? { position: [0, 0, 0] }
    : { position: [0, 0, 0], warning: '모델이 대상지 범위 밖에 있습니다. Rhino 에서 context.obj 좌표계로 모델링했는지 확인하거나 "카메라 앞 지면에 놓기"를 고르세요.' };
}

/** 모델 바닥(boundsMinY × scale)이 지형에 닿도록 y 를 맞춘다. */
export function groundModel(model: PlacedModel, terrainHeightAt: (x: number, z: number) => number, boundsMinY: number): PlacedModel {
  const [x, , z] = model.position;
  return { ...model, position: [x, terrainHeightAt(x, z) - boundsMinY * model.scale, z] };
}
