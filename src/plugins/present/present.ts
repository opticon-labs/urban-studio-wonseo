/** 발표 모드의 순수 로직(키 매핑, 인덱스). React 없이 테스트한다. URL 플래그는 core/url.ts 에서 재수출. */
export { PRESENT_PARAM, parsePresentFlag, withPresentFlag } from '@/core/url';

export type PresentAction = 'next' | 'prev' | 'first' | 'last' | 'exit' | { goto: number };

export function keyToAction(key: string): PresentAction | null {
  switch (key) {
    case 'ArrowRight': case ' ': case 'PageDown': return 'next';
    case 'ArrowLeft': case 'PageUp': return 'prev';
    case 'Home': return 'first';
    case 'End': return 'last';
    case 'Escape': return 'exit';
  }
  if (/^[1-9]$/.test(key)) return { goto: Number(key) - 1 };
  return null;
}

/** 범위 밖 번호는 가장 가까운 장으로(예: 3장짜리에서 9 → 3장) */
export function clampIndex(i: number, len: number): number {
  if (len <= 0) return 0;
  return Math.min(len - 1, Math.max(0, i));
}
