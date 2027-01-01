/** 발표 모드의 순수 로직(URL 플래그, 키 매핑). React 없이 테스트한다. */

export const PRESENT_PARAM = 'present';

/** `?present` 또는 `?present=1` 이면 발표 모드 */
export function parsePresentFlag(search: string): boolean {
  const v = new URLSearchParams(search).get(PRESENT_PARAM);
  return v === '' || v === '1';
}

/** href 에 present=1 을 붙이거나 뗀다. 다른 파라미터와 해시는 유지. */
export function withPresentFlag(href: string, on: boolean): string {
  const u = new URL(href);
  if (on) u.searchParams.set(PRESENT_PARAM, '1');
  else u.searchParams.delete(PRESENT_PARAM);
  return u.toString();
}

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

export function clampIndex(i: number, len: number): number {
  if (len <= 0) return 0;
  return Math.min(len - 1, Math.max(0, i));
}
