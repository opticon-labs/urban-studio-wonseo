/**
 * 전/후 비교: "전"이면 배치한 모델을 숨기고 철거한 건물을 되살린다. 단축키 B.
 * 저장되지 않는 일시 상태(store.compareBefore)라 발표 중 자유롭게 토글할 수 있다.
 */
import { useEffect } from 'react';
import { definePlugin } from '@/plugins/types';
import { useSceneStore } from '@/core/store';

function Panel() {
  const before = useSceneStore((s) => s.compareBefore);
  const set = useSceneStore((s) => s.setCompareBefore);
  const models = useSceneStore((s) => s.scene.models.length);
  const demolished = useSceneStore((s) => s.scene.demolished.length);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return;
      if (e.key === 'b' || e.key === 'B') set(!useSceneStore.getState().compareBefore);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [set]);

  return (
    <>
      <div className="flex rounded-md border border-slate-300 overflow-hidden text-sm">
        <button type="button" onClick={() => set(true)} className={`flex-1 py-2 ${before ? 'bg-slate-800 text-white font-semibold' : 'bg-white text-slate-700 hover:bg-slate-50'}`}>
          전 (현황)
        </button>
        <button type="button" onClick={() => set(false)} className={`flex-1 py-2 border-l border-slate-300 ${!before ? 'bg-blue-600 text-white font-semibold' : 'bg-white text-slate-700 hover:bg-slate-50'}`}>
          후 (제안)
        </button>
      </div>
      <p className="text-xs text-slate-500">
        단축키 <b>B</b>. "전"에서는 모델 {models}개를 숨기고 철거한 건물 {demolished}개를 되살립니다.
      </p>
    </>
  );
}

export default definePlugin({ id: 'compare', title: '전/후 비교', order: 20, Panel });
