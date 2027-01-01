import type { ReactNode } from 'react';

/** 우측 사이드바 컨테이너 */
export function Panel({ children, hidden = false }: { children: ReactNode; hidden?: boolean }) {
  return <aside className={`w-80 shrink-0 h-full overflow-y-auto bg-white border-l border-slate-200 text-slate-800 ${hidden ? 'hidden' : ''}`}>{children}</aside>;
}
