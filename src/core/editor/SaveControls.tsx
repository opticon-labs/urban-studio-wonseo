import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/ui/Button';
import { isDev, useSceneStore, type TransformMode } from '@/core/store';
import { devApi } from '@/core/dev/devApi';

const MODES: { key: TransformMode; label: string; hotkey: string }[] = [
  { key: 'translate', label: '이동', hotkey: 'W' },
  { key: 'rotate', label: '회전', hotkey: 'E' },
  { key: 'scale', label: '크기', hotkey: 'R' },
];

function isTyping() {
  const el = document.activeElement;
  return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement;
}

/** 툴바: 저장 버튼(Ctrl+S)·변환 모드·단축키(W/E/R, Delete, Esc). 배포 빌드에선 읽기 전용 배지만. */
export function SaveControls() {
  const dirty = useSceneStore((s) => s.dirty);
  const scene = useSceneStore((s) => s.scene);
  const markSaved = useSceneStore((s) => s.markSaved);
  const mode = useSceneStore((s) => s.transformMode);
  const setMode = useSceneStore((s) => s.setTransformMode);
  const [status, setStatus] = useState<string>('');

  const save = useCallback(async () => {
    try {
      await devApi.saveScene(useSceneStore.getState().scene);
      markSaved();
      setStatus('저장됨 ' + new Date().toLocaleTimeString('ko-KR'));
    } catch (e) {
      setStatus('저장 실패: ' + (e instanceof Error ? e.message : String(e)));
    }
  }, [markSaved]);

  useEffect(() => {
    if (!isDev) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); void save(); return; }
      if (isTyping()) return;
      const st = useSceneStore.getState();
      if (e.key === 'w' || e.key === 'W') setMode('translate');
      else if (e.key === 'e' || e.key === 'E') setMode('rotate');
      else if (e.key === 'r' || e.key === 'R') setMode('scale');
      else if (e.key === 'Escape') st.select(null);
      else if ((e.key === 'Delete' || e.key === 'Backspace') && st.selectedId) st.removeModel(st.selectedId);
    };
    const onUnload = (e: BeforeUnloadEvent) => { if (useSceneStore.getState().dirty) e.preventDefault(); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('beforeunload', onUnload);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('beforeunload', onUnload); };
  }, [save, setMode]);

  if (!isDev) {
    return <span className="ml-auto rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">읽기 전용 · 모델 {scene.models.length}개</span>;
  }
  return (
    <>
      <div className="flex rounded-md border border-slate-300 overflow-hidden text-sm">
        {MODES.map((m) => (
          <button
            key={m.key}
            type="button"
            title={`단축키 ${m.hotkey}`}
            onClick={() => setMode(m.key)}
            className={`px-3 py-1 ${mode === m.key ? 'bg-blue-50 text-blue-700 font-semibold' : 'bg-white text-slate-700 hover:bg-slate-50'} border-r last:border-r-0 border-slate-300`}
          >
            {m.label} <span className="text-slate-400 text-xs">{m.hotkey}</span>
          </button>
        ))}
      </div>
      <span className="ml-auto text-xs text-slate-500">{status}</span>
      <Button variant={dirty ? 'primary' : 'default'} onClick={() => void save()} title="Ctrl+S">
        {dirty ? '저장 *' : '저장'}
      </Button>
    </>
  );
}
