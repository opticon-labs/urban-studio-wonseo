import { useCallback, useEffect, useState } from 'react';
import type { CameraView } from '@/core/store';
import { useCamera } from '@/core/hooks/useCamera';
import { useSceneStore } from '@/core/store';
import type { Bookmark } from '@/shared/types';

export const MOVE_MS = 1500;

export function interpolateView(a: CameraView, b: CameraView, t: number): CameraView {
  const k = Math.min(1, Math.max(0, t));
  const lerp3 = (x: number[], y: number[]) => x.map((v, i) => v + (y[i] - v) * k) as [number, number, number];
  return { position: lerp3(a.position, b.position), target: lerp3(a.target, b.target) };
}

export function nextIndex(i: number, len: number, dir: 1 | -1): number {
  if (len <= 0) return 0;
  return (i + dir + len) % len;
}

/** 북마크 목록을 순서대로 넘기며 카메라를 이동. ←/→ 키 지원. */
export function useTourPlayer(bookmarks: Bookmark[]) {
  const camera = useCamera();
  const [index, setIndex] = useState<number | null>(null);

  const goTo = useCallback((i: number, animate = true) => {
    const b = bookmarks[i];
    if (!b) return;
    setIndex(i);
    camera.setView({ position: b.position, target: b.target }, animate ? MOVE_MS : 0);
  }, [bookmarks, camera]);

  const step = useCallback((dir: 1 | -1) => {
    if (bookmarks.length === 0) return;
    goTo(nextIndex(index ?? (dir === 1 ? -1 : 0), bookmarks.length, dir));
  }, [bookmarks.length, goTo, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return;
      if (useSceneStore.getState().presenting) return; // 발표 모드에서는 present 플러그인이 ←/→ 를 쓴다
      if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step]);

  return { index, goTo, step };
}
