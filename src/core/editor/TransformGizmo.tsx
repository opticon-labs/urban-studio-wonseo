import { useEffect, useState } from 'react';
import { TransformControls } from '@react-three/drei';
import type { Object3D } from 'three';
import { isDev, useSceneStore } from '@/core/store';
import { getModelObject } from '@/core/scene/PlacedModels';
import { yawOf } from './placement';

/** three-stdlib TransformControls 의 내부 기즈모 구조(필요한 부분만). */
type ControlsWithGizmo = { gizmo?: { gizmo: Record<string, Object3D>; picker: Record<string, Object3D> } };

/**
 * 회전 기즈모에서 화면축(E)·자유(XYZE) 손잡이를 떼어 낸다.
 * showX/showZ 로는 숨길 수 없고, 잡으면 모델이 기울어지므로 수직축(Y) 고리만 남긴다.
 */
function keepOnlyYawRing(controls: ControlsWithGizmo | null) {
  const g = controls?.gizmo;
  if (!g) return;
  for (const group of [g.gizmo.rotate, g.picker.rotate]) {
    for (const child of [...group.children]) {
      if (child.name === 'E' || child.name === 'XYZE') group.remove(child);
    }
  }
}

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
      ref={(c: unknown) => keepOnlyYawRing(c as ControlsWithGizmo | null)}
      object={obj}
      mode={mode}
      // 회전은 수직축(Y) 한 고리만. 이동·크기는 세 축 모두.
      showX={mode !== 'rotate'}
      showZ={mode !== 'rotate'}
      onMouseDown={() => setGizmoDragging(true)}
      onMouseUp={() => {
        setTimeout(() => setGizmoDragging(false), 0);
        updateModel(selectedId, {
          position: obj.position.toArray() as [number, number, number],
          rotationY: yawOf(obj.quaternion),
          scale: obj.scale.x,
        });
      }}
    />
  );
}
