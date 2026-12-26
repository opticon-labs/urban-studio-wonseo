import { useEffect, useState } from 'react';
import { TransformControls } from '@react-three/drei';
import type { Object3D } from 'three';
import { isDev, useSceneStore } from '@/core/store';
import { getModelObject } from '@/core/scene/PlacedModels';

/** 선택한 모델에 이동/회전/크기 기즈모. 드래그가 끝나면 store 에 반영. 개발 서버에서만. */
export function TransformGizmo() {
  const selectedId = useSceneStore((s) => s.selectedId);
  const mode = useSceneStore((s) => s.transformMode);
  const updateModel = useSceneStore((s) => s.updateModel);
  const setGizmoDragging = useSceneStore((s) => s.setGizmoDragging);
  const [obj, setObj] = useState<Object3D | null>(null);

  useEffect(() => {
    if (!selectedId) { setObj(null); return; }
    // 모델이 아직 로드 중일 수 있으므로 잠깐 폴링
    let tries = 0;
    const tick = () => {
      const o = getModelObject(selectedId);
      if (o) setObj(o);
      else if (tries++ < 50) setTimeout(tick, 100);
    };
    tick();
  }, [selectedId]);

  if (!isDev || !obj || !selectedId) return null;
  return (
    <TransformControls
      object={obj}
      mode={mode}
      showY={mode !== 'rotate'}
      showX={mode !== 'rotate'}
      showZ={mode !== 'rotate'}
      onMouseDown={() => setGizmoDragging(true)}
      onMouseUp={() => {
        setTimeout(() => setGizmoDragging(false), 0);
        updateModel(selectedId, {
          position: obj.position.toArray() as [number, number, number],
          rotationY: obj.rotation.y,
          scale: obj.scale.x,
        });
      }}
    />
  );
}
