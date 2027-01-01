/**
 * 발표 모드: 같은 URL 에 `?present` 를 붙이면 헤더·사이드바가 사라지고 장(step)별 카메라·전/후·태양이 넘어간다.
 * 장은 public/presentation.json (규칙: src/shared/presentation.ts). 편집·저장은 개발 서버에서만.
 * 원칙: 카메라는 사람이 잡는다("현재 뷰로 장 추가"). 에이전트는 글과 순서만 다듬는다.
 */
import { useEffect, useState } from 'react';
import { definePlugin } from '@/plugins/types';
import { isDev, newId, useSceneStore } from '@/core/store';
import { useCamera } from '@/core/hooks/useCamera';
import { devApi } from '@/core/dev/devApi';
import { Button } from '@/ui/Button';
import { LIMITS, validatePresentation, type PresentationStep } from '@/shared/presentation';
import { keyToAction, withPresentFlag } from './present';
import { goToStep, patchSteps, usePresentStore, usePresentation } from './usePresentation';

function isTyping() {
  const el = document.activeElement;
  return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement;
}

function setPresentMode(on: boolean) {
  history.replaceState(null, '', withPresentFlag(location.href, on));
  if (on) usePresentStore.setState({ index: null }); // 항상 1장부터
  useSceneStore.getState().setPresenting(on);
  if (on && document.fullscreenEnabled && !document.fullscreenElement) void document.documentElement.requestFullscreen().catch(() => {});
  if (!on && document.fullscreenElement) void document.exitFullscreen().catch(() => {});
}

/** 사이드바: 장 목록·편집·저장·발표 시작 */
function Panel() {
  const { doc, index, loadError, dirty, setDoc } = usePresentation();
  const bookmarks = useSceneStore((s) => s.scene.bookmarks);
  const compareBefore = useSceneStore((s) => s.compareBefore);
  const shadow = useSceneStore((s) => s.scene.plugins.shadow as { date?: string; hour?: number } | undefined);
  const camera = useCamera();
  const [msg, setMsg] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const errors = validatePresentation(doc, bookmarks);

  const addStep = () => {
    const step: PresentationStep = {
      id: newId(),
      title: `${doc.steps.length + 1}장`,
      body: '',
      view: camera.getView(),
      compare: compareBefore ? 'before' : 'after',
      ...(shadow?.date && typeof shadow.hour === 'number' ? { sun: { date: shadow.date, hour: shadow.hour } } : {}),
    };
    patchSteps((s) => [...s, step]);
    usePresentStore.setState({ index: doc.steps.length });
  };
  const update = (id: string, patch: Partial<PresentationStep>) => patchSteps((s) => s.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const move = (id: string, dir: -1 | 1) => patchSteps((s) => {
    const i = s.findIndex((x) => x.id === id); const j = i + dir;
    if (i < 0 || j < 0 || j >= s.length) return s;
    const arr = [...s]; [arr[i], arr[j]] = [arr[j], arr[i]]; return arr;
  });
  const save = async () => {
    try { await devApi.savePresentation(doc); setDoc(doc, false); setMsg('presentation.json 저장됨'); }
    catch (e) { setMsg(e instanceof Error ? e.message : String(e)); }
  };

  return (
    <>
      <div className="flex flex-wrap gap-1">
        <Button size="sm" variant="primary" onClick={() => setPresentMode(true)} disabled={doc.steps.length === 0}>발표 시작</Button>
        {isDev && <Button size="sm" onClick={addStep}>현재 뷰로 장 추가</Button>}
        {isDev && <Button size="sm" variant={dirty ? 'primary' : 'default'} onClick={() => void save()} disabled={errors.length > 0}>{dirty ? '저장 *' : '저장'}</Button>}
      </div>
      {isDev && (
        <label className="flex items-center gap-2 text-xs text-slate-600">
          제목
          <input value={doc.title} maxLength={LIMITS.title} onChange={(e) => setDoc({ ...doc, title: e.target.value })} className="flex-1 rounded border border-slate-300 px-1 py-0.5 text-sm" placeholder="발표 제목" />
        </label>
      )}
      {doc.steps.length === 0 && (
        <p className="text-xs text-slate-500">{isDev ? '카메라를 잡고 전/후·시각을 맞춘 뒤 "현재 뷰로 장 추가"를 누르세요. 장 하나 = 화면에서 보이는 것 하나.' : '발표 장이 없습니다.'}</p>
      )}
      <ol className="flex flex-col gap-1">
        {doc.steps.map((s, i) => (
          <li key={s.id} className={`rounded px-1 py-0.5 text-xs ${i === index ? 'bg-blue-50 text-blue-800' : ''}`}>
            <div className="flex items-center gap-1">
              <span className="w-4 text-slate-400">{i + 1}</span>
              {editing === s.id && isDev ? (
                <input autoFocus defaultValue={s.title} maxLength={LIMITS.title} className="flex-1 rounded border border-slate-300 px-1"
                  onBlur={(e) => { update(s.id, { title: e.target.value || s.title }); setEditing(null); }}
                  onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setEditing(null); }} />
              ) : (
                <button type="button" className="flex-1 truncate text-left py-0.5" onClick={() => goToStep(i)} onDoubleClick={() => isDev && setEditing(s.id)}>{s.title}</button>
              )}
              {isDev && (
                <>
                  <button type="button" title="현재 카메라·전후·시각으로 갱신" className="text-slate-400 hover:text-slate-700"
                    onClick={() => update(s.id, { view: camera.getView(), bookmark: undefined, compare: compareBefore ? 'before' : 'after', ...(shadow?.date && typeof shadow.hour === 'number' ? { sun: { date: shadow.date, hour: shadow.hour } } : {}) })}>⟳</button>
                  <button type="button" className="text-slate-400 hover:text-slate-700" onClick={() => move(s.id, -1)}>↑</button>
                  <button type="button" className="text-slate-400 hover:text-slate-700" onClick={() => move(s.id, 1)}>↓</button>
                  <button type="button" className="text-red-400 hover:text-red-600" onClick={() => patchSteps((arr) => arr.filter((x) => x.id !== s.id))}>×</button>
                </>
              )}
            </div>
            {isDev ? (
              <textarea value={s.body} maxLength={LIMITS.body} rows={2} placeholder="화면에서 확인되는 사실 하나 (120자)" onChange={(e) => update(s.id, { body: e.target.value })}
                className="mt-0.5 w-full resize-none rounded border border-slate-200 px-1 py-0.5 text-xs text-slate-700" />
            ) : s.body ? <p className="pl-5 text-slate-500">{s.body}</p> : null}
            <p className="pl-5 text-slate-400">{s.compare === 'before' ? '전' : s.compare === 'after' ? '후' : '전/후 그대로'}{s.sun ? ` · ${s.sun.date} ${String(Math.floor(s.sun.hour)).padStart(2, '0')}시` : ''}{s.bookmark ? ` · 북마크 ${s.bookmark}` : ''}</p>
          </li>
        ))}
      </ol>
      {errors.length > 0 && doc.steps.length > 0 && <pre className="whitespace-pre-wrap rounded border border-amber-300 bg-amber-50 p-1 text-xs text-amber-900">{errors.join('\n')}</pre>}
      {loadError && <pre className="whitespace-pre-wrap rounded border border-amber-300 bg-amber-50 p-1 text-xs text-amber-900">{loadError}</pre>}
      {msg && <p className="text-xs text-slate-500">{msg}</p>}
      <p className="text-xs text-slate-400">발표: 주소 뒤에 <code>?present</code>. ←/→ 이동, 숫자 점프, Esc 종료. 규칙은 docs/presentation-guide.md</p>
    </>
  );
}

/** 발표 모드일 때만 보이는 카드 + 키보드 */
function Overlay() {
  const presenting = useSceneStore((s) => s.presenting);
  const site = useSceneStore((s) => s.site);
  const { doc, index, loaded } = usePresentation();
  const n = doc.steps.length;

  // 진입 시 1번 장으로(대상지가 로드된 뒤, 애니메이션 없이)
  useEffect(() => {
    if (presenting && loaded && site && n > 0 && usePresentStore.getState().index === null) goToStep(0, 0);
  }, [presenting, loaded, site, n]);

  useEffect(() => {
    if (!presenting) return;
    const onKey = (e: KeyboardEvent) => {
      if (isTyping()) return;
      const a = keyToAction(e.key);
      if (!a) return;
      e.preventDefault();
      const i = usePresentStore.getState().index ?? 0;
      if (a === 'exit') setPresentMode(false);
      else if (a === 'next') goToStep(i + 1);
      else if (a === 'prev') goToStep(i - 1);
      else if (a === 'first') goToStep(0);
      else if (a === 'last') goToStep(n - 1);
      else goToStep(a.goto);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [presenting, n]);

  if (!presenting) return null;
  const step = index !== null ? doc.steps[index] : undefined;
  return (
    <>
      <div className="pointer-events-auto absolute bottom-6 left-6 max-w-xl rounded-lg border border-slate-200 bg-white/90 px-5 py-4 shadow-lg backdrop-blur">
        {step ? (
          <>
            <h2 className="text-lg font-bold text-slate-900">{step.title}</h2>
            {step.body && <p className="mt-1 text-sm leading-relaxed text-slate-700">{step.body}</p>}
            <p className="mt-2 text-xs tabular-nums text-slate-400">{(index ?? 0) + 1} / {n}{doc.title ? ` · ${doc.title}` : ''}</p>
          </>
        ) : (
          <p className="text-sm text-slate-600">{loaded ? '발표 장이 없습니다. 개발 서버의 "발표" 패널에서 장을 추가하세요.' : '불러오는 중…'}</p>
        )}
      </div>
      <div className="pointer-events-auto absolute bottom-6 right-6 flex items-center gap-2 text-xs text-slate-500">
        <span>← → 넘기기 · 숫자 점프 · B 전/후</span>
        <Button size="sm" onClick={() => setPresentMode(false)}>종료 (Esc)</Button>
      </div>
    </>
  );
}

export default definePlugin({ id: 'present', title: '발표', order: 35, Panel, Overlay });
