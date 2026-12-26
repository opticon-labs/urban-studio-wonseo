import { Canvas } from '@react-three/fiber';
import { Lights } from './Lights';
import { Terrain } from './Terrain';
import { ContourLines } from './ContourLines';
import { Buildings } from './Buildings';
import { GroundLayers } from './DrapedPolygons';
import { CameraRig } from './CameraRig';

/** 3D 장면 전체. 플러그인 Scene 과 편집기는 뒤 Task 에서 여기에 끼운다. */
export function SceneRoot({ children }: { children?: React.ReactNode }) {
  return (
    <Canvas
      shadows="variance"
      camera={{ fov: 45, near: 0.5, far: 20000, position: [400, 300, 400] }}
      gl={{ preserveDrawingBuffer: true, antialias: true }}
      className="bg-slate-200"
      onCreated={(state) => {
        // 개발 중 콘솔에서 window.__r3f.scene / .gl / .camera 로 장면을 들여다볼 수 있게
        if (import.meta.env.DEV) (window as unknown as { __r3f: unknown }).__r3f = state;
      }}
    >
      <Lights />
      <Terrain />
      <ContourLines />
      <GroundLayers />
      <Buildings />
      <CameraRig />
      {children}
    </Canvas>
  );
}
