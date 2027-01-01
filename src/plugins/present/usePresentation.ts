/**
 * 발표 문서(`/presentation.json`)와 현재 장 번호. Panel 과 Overlay 가 같은 상태를 보도록 작은 스토어로 둔다.
 * 편집(개발 서버)은 doc 을 바꾸고 devApi.savePresentation 으로 저장한다.
 */
import { useEffect } from 'react';
import { create } from 'zustand';
import { emptyPresentation, sanitizePresentation, validatePresentation, type PresentationFile, type PresentationStep } from '@/shared/presentation';
import { applyStepToStore } from './apply';
import { clampIndex } from './present';

export const MOVE_MS = 1500;

interface PresentState {
  doc: PresentationFile;
  loaded: boolean;
  loadError: string | null;
  index: number | null;
  dirty: boolean;
  setDoc(doc: PresentationFile, dirty?: boolean): void;
  setIndex(i: number | null): void;
}

export const usePresentStore = create<PresentState>((set) => ({
  doc: emptyPresentation(),
  loaded: false,
  loadError: null,
  index: null,
  dirty: false,
  setDoc: (doc, dirty = true) => set({ doc, dirty }),
  setIndex: (index) => set({ index }),
}));

const loading = new Map<string, Promise<void>>();

/** URL 당 한 번만 불러온다. 파일이 없으면 빈 문서, 깨졌으면 정제한 문서 + loadError 에 이유. */
export function loadPresentation(url = '/presentation.json'): Promise<void> {
  const cached = loading.get(url);
  if (cached) return cached;
  const p = (async () => {
    try {
      const res = await fetch(url);
      // 파일이 없으면 404(배포) 또는 index.html(개발 서버의 SPA 폴백) → 빈 문서로 시작
      const isJson = (res.headers.get('content-type') ?? '').includes('json');
      if (res.status === 404 || (res.ok && !isJson)) { usePresentStore.setState({ loaded: true }); return; }
      if (!res.ok) throw new Error(`${url} 을 불러오지 못했습니다 (${res.status})`);
      const json: unknown = await res.json();
      // 북마크 참조는 scene.json 이 아직 안 왔을 수 있어 여기서는 검사하지 않는다(패널이 실시간으로 검사).
      const errors = validatePresentation(json, undefined);
      usePresentStore.setState({
        doc: sanitizePresentation(json),
        loaded: true,
        loadError: errors.length ? `presentation.json 에 문제가 있습니다:\n${errors.join('\n')}` : null,
      });
    } catch (e) {
      usePresentStore.setState({ loaded: true, loadError: e instanceof Error ? e.message : String(e) });
    }
  })();
  loading.set(url, p);
  return p;
}

/** 장으로 이동: 스토어 index 갱신 + 카메라·전/후·태양 적용 */
export function goToStep(i: number, animateMs = MOVE_MS): void {
  const { doc } = usePresentStore.getState();
  if (doc.steps.length === 0) return;
  const k = clampIndex(i, doc.steps.length);
  usePresentStore.setState({ index: k });
  applyStepToStore(doc.steps[k], animateMs);
}

/** 문서를 고치는 헬퍼(개발 서버 전용 UI 에서 사용) */
export function patchSteps(fn: (steps: PresentationStep[]) => PresentationStep[]): void {
  const { doc, setDoc } = usePresentStore.getState();
  setDoc({ ...doc, steps: fn(doc.steps) });
}

export function usePresentation() {
  const state = usePresentStore();
  useEffect(() => { void loadPresentation(); }, []);
  return state;
}
