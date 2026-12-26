import { useSceneStore } from '@/core/store';

/** 대상지 매니페스트(원점 위경도, bbox, 지형 메타). 로딩 전엔 null. */
export function useSite() {
  return useSceneStore((s) => s.site);
}
