import { useSceneStore } from '@/core/store';
import type { Vec3 } from '@/shared/types';

/** 태양(DirectionalLight) 방향. 단위 벡터, y 가 위. y<=0 이면 밤으로 취급된다. */
export function useSunLight(): { direction: Vec3; setDirection: (dir: Vec3) => void } {
  const direction = useSceneStore((s) => s.sunDirection);
  const setDirection = useSceneStore((s) => s.setSun);
  return { direction, setDirection };
}
