import type { ReactNode } from 'react';

/** 우측 사이드바 컨테이너 */
export function Panel({ children }: { children: ReactNode }) {
  return <aside className="w-80 shrink-0 h-full overflow-y-auto bg-white border-l border-slate-200 text-slate-800">{children}</aside>;
}
