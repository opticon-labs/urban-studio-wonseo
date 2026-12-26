import { useSceneStore } from '@/core/store';

/** 현재 3D 화면을 PNG Blob 으로. 캔버스가 준비되기 전엔 거부된다. */
export function useScreenshot(): () => Promise<Blob> {
  const fn = useSceneStore((s) => s.screenshot);
  return fn ?? (() => Promise.reject(new Error('캔버스가 아직 준비되지 않았습니다.')));
}

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
