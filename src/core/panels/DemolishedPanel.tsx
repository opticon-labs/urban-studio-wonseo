import { Section } from '@/ui/Section';
import { Button } from '@/ui/Button';
import { isDev, useSceneStore } from '@/core/store';

/** 철거한 건물 목록과 복원 */
export function DemolishedPanel() {
  const demolished = useSceneStore((s) => s.scene.demolished);
  const data = useSceneStore((s) => s.data);
  const restore = useSceneStore((s) => s.restore);
  if (demolished.length === 0) return null;
  const nameOf = (ufid: string) => {
    const f = data?.buildings.features.find((b) => b.properties.ufid === ufid);
    const p = f?.properties as Record<string, unknown> | undefined;
    return (p?.['명칭'] as string) || (p?.['용도'] as string) || `${p?.floors ?? '?'}층 건물`;
  };
  return (
    <Section title={`철거한 건물 (${demolished.length})`} defaultOpen={false}>
      {demolished.map((u) => (
        <div key={u} className="flex items-center gap-2 text-xs">
          <span className="flex-1 truncate" title={u}>{nameOf(u)}</span>
          {isDev && <Button size="sm" onClick={() => restore(u)}>복원</Button>}
        </div>
      ))}
    </Section>
  );
}
