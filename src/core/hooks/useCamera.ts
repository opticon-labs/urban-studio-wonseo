import { useSceneStore, type CameraApi, type CameraView } from '@/core/store';

const noop: CameraApi = { getView: () => ({ position: [0, 0, 0], target: [0, 0, 0] }), setView: () => {} };

/** 현재 카메라 뷰 읽기/이동. setView(view, 1500) 처럼 ms 를 주면 부드럽게 이동. */
export function useCamera(): CameraApi {
  return useSceneStore((s) => s.camera) ?? noop;
}
export type { CameraView };
