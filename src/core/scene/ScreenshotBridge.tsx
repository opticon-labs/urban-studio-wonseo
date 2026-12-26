import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { useSceneStore } from '@/core/store';

/** Canvas 안에서 gl 을 잡아 store.screenshot 에 캡처 함수를 등록한다. */
export function ScreenshotBridge() {
  const { gl, scene, camera } = useThree();
  const setScreenshot = useSceneStore((s) => s.setScreenshot);
  useEffect(() => {
    setScreenshot(() => new Promise<Blob>((resolve, reject) => {
      gl.render(scene, camera);
      gl.domElement.toBlob((b) => (b ? resolve(b) : reject(new Error('스크린샷 실패'))), 'image/png');
    }));
    return () => setScreenshot(null);
  }, [gl, scene, camera, setScreenshot]);
  return null;
}
