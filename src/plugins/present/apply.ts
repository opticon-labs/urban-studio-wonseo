/** 발표 장 하나를 스토어에 적용한다(카메라·전/후·태양). present.ts 와 달리 스토어에 의존한다. */
import { useSceneStore } from '@/core/store';
import { resolveView, type PresentationStep } from '@/shared/presentation';

/**
 * 장의 뷰로 카메라를 옮기고(animateMs), compare·sun 이 있으면 적용한다.
 * 발표 중 바뀐 태양 상태가 "저장 안 됨" 경고를 만들지 않도록, 원래 저장된 상태였다면 dirty 를 되돌린다.
 */
export function applyStepToStore(step: PresentationStep, animateMs: number): void {
  const st = useSceneStore.getState();
  const wasDirty = st.dirty;
  const view = resolveView(step, st.scene.bookmarks);
  if (view && st.camera) st.camera.setView(view, animateMs);
  if (step.compare) st.setCompareBefore(step.compare === 'before');
  if (step.sun) st.setPluginState('shadow', { date: step.sun.date, hour: step.sun.hour });
  if (!wasDirty && useSceneStore.getState().dirty) st.markSaved();
}
