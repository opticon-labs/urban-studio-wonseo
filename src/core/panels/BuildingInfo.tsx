import { Section } from '@/ui/Section';
import { Button } from '@/ui/Button';
import { isDev, useSceneStore } from '@/core/store';

/** 클릭한 기존 건물의 속성 + 철거 버튼(개발 서버) */
export function BuildingInfo() {
  const ufid = useSceneStore((s) => s.selectedBuilding);
  const data = useSceneStore((s) => s.data);
  const demolished = useSceneStore((s) => s.scene.demolished);
  const { demolish, restore, selectBuilding } = useSceneStore.getState();
  if (!ufid || !data) return null;
  const f = data.buildings.features.find((b) => b.properties.ufid === ufid);
  if (!f) return null;
  const p = f.properties as Record<string, unknown>;
  const isDemolished = demolished.includes(ufid);
  const rows: [string, unknown][] = [
    ['명칭', p['명칭'] || '-'],
    ['용도', p['용도'] || '-'],
    ['종류', p['종류'] || '-'],
    ['층수', p.floors],
    ['높이', `${Number(p.height).toFixed(1)} m`],
    ['지반고', `${Number(p.baseZ).toFixed(1)} m`],
  ];
  return (
    <Section title="선택한 건물" right={<button type="button" className="text-xs text-slate-400 hover:text-slate-700" onClick={() => selectBuilding(null)}>닫기</button>}>
      <table className="text-xs">
        <tbody>
          {rows.map(([k, v]) => (
            <tr key={k}><td className="pr-3 text-slate-500 whitespace-nowrap">{k}</td><td>{String(v)}</td></tr>
          ))}
        </tbody>
      </table>
      <p className="text-[10px] text-slate-400 break-all">UFID {ufid}</p>
      {isDev && (
        isDemolished
          ? <Button size="sm" onClick={() => restore(ufid)}>철거 취소</Button>
          : <Button size="sm" variant="danger" onClick={() => { demolish(ufid); selectBuilding(null); }}>이 건물 철거</Button>
      )}
    </Section>
  );
}
