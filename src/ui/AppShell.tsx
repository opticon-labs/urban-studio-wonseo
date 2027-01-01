import type { ReactNode } from 'react';
import { Panel } from './Panel';

/** 상단 툴바 + 중앙 캔버스 + 우측 사이드바. chrome=false(발표 모드)면 캔버스만. */
export function AppShell({ toolbar, sidebar, children, chrome = true }: { toolbar: ReactNode; sidebar: ReactNode; children: ReactNode; chrome?: boolean }) {
  return (
    <div className="h-full flex flex-col bg-slate-100">
      {/* 발표 모드에서는 숨기기만 한다(언마운트하지 않음): 패널 안의 단축키(B 전/후 등)와 저장 경고가 살아 있어야 한다 */}
      <header className={`h-12 shrink-0 items-center gap-3 px-4 bg-white border-b border-slate-200 ${chrome ? 'flex' : 'hidden'}`}>
        <h1 className="font-bold text-slate-900 tracking-tight">Urban Studio</h1>
        <div className="flex-1 flex items-center gap-2">{toolbar}</div>
      </header>
      <div className="flex-1 flex min-h-0">
        <main className="flex-1 relative min-w-0">{children}</main>
        <Panel hidden={!chrome}>{sidebar}</Panel>
      </div>
    </div>
  );
}
