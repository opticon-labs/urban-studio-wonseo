import { useState, type ReactNode } from 'react';

/** 사이드바의 접을 수 있는 섹션. 플러그인 Panel 은 자동으로 이 안에 들어간다. */
export function Section({ title, children, defaultOpen = true, right }: { title: string; children: ReactNode; defaultOpen?: boolean; right?: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="border-b border-slate-200">
      <header className="flex items-center gap-2 px-3 py-2 bg-slate-50">
        <button type="button" className="flex-1 text-left text-sm font-semibold text-slate-800" onClick={() => setOpen(!open)}>
          <span className="inline-block w-4 text-slate-400">{open ? '▾' : '▸'}</span>
          {title}
        </button>
        {right}
      </header>
      {open && <div className="px-3 py-2 flex flex-col gap-2 text-sm">{children}</div>}
    </section>
  );
}
