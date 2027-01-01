/** URL 플래그(발표 모드 `?present`). core 가 플러그인 폴더에 의존하지 않도록 여기에 둔다. */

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
