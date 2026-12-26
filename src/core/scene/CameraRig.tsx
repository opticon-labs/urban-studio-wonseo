import { useEffect, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useSceneStore, type CameraView } from '@/core/store';

/** OrbitControls + 카메라 API(store.camera) 등록. 플러그인은 useCamera() 로 쓴다. */
export function CameraRig() {
  const controls = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const setCamera = useSceneStore((s) => s.setCamera);
  const bbox = useSceneStore((s) => s.site?.bbox);
  const anim = useRef<{ from: CameraView; to: CameraView; t: number; ms: number } | null>(null);
  const initialised = useRef(false);

  useEffect(() => {
    if (!bbox || initialised.current || !controls.current) return;
    initialised.current = true;
    const size = Math.max(bbox.maxX - bbox.minX, bbox.maxY - bbox.minY);
    camera.position.set(size * 0.5, size * 0.45, size * 0.5);
    controls.current.target.set(0, 0, 0);
    controls.current.update();
  }, [bbox, camera]);

  useEffect(() => {
    setCamera({
      getView: () => {
        const t = controls.current?.target ?? new Vector3();
        return { position: camera.position.toArray() as [number, number, number], target: t.toArray() as [number, number, number] };
      },
      setView: (view, animateMs = 0) => {
        if (!controls.current) return;
        if (animateMs <= 0) {
          camera.position.set(...view.position);
          controls.current.target.set(...view.target);
          controls.current.update();
          return;
        }
        const from: CameraView = {
          position: camera.position.toArray() as [number, number, number],
          target: controls.current.target.toArray() as [number, number, number],
        };
        anim.current = { from, to: view, t: 0, ms: animateMs };
      },
    });
    return () => setCamera(null);
  }, [camera, setCamera]);

  useFrame((_, dt) => {
    const a = anim.current;
    if (!a || !controls.current) return;
    a.t = Math.min(1, a.t + (dt * 1000) / a.ms);
    const k = a.t < 0.5 ? 2 * a.t * a.t : 1 - Math.pow(-2 * a.t + 2, 2) / 2; // easeInOut
    const lerp = (x: number, y: number) => x + (y - x) * k;
    camera.position.set(lerp(a.from.position[0], a.to.position[0]), lerp(a.from.position[1], a.to.position[1]), lerp(a.from.position[2], a.to.position[2]));
    controls.current.target.set(lerp(a.from.target[0], a.to.target[0]), lerp(a.from.target[1], a.to.target[1]), lerp(a.from.target[2], a.to.target[2]));
    controls.current.update();
    if (a.t >= 1) anim.current = null;
  });

  return <OrbitControls ref={controls} makeDefault maxPolarAngle={Math.PI / 2 - 0.02} enableDamping dampingFactor={0.1} />;
}
