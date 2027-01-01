import { useState } from 'react';
import { Section } from '@/ui/Section';
import { Button } from '@/ui/Button';
import { Slider } from '@/ui/Slider';
import { isDev, useSceneStore } from '@/core/store';
import { useTerrainHeight } from '@/core/hooks/useTerrainHeight';
import { getModelBounds } from '@/core/scene/PlacedModels';
import { groundModel, yawDegrees } from '@/core/editor/placement';

/** 배치된 모델 목록: 선택·이름 변경·표시·복제·삭제·지면에 놓기 */
export function ModelsPanel() {
  const models = useSceneStore((s) => s.scene.models);
  const selectedId = useSceneStore((s) => s.selectedId);
  const sceneErrors = useSceneStore((s) => s.sceneErrors);
  const { select, updateModel, removeModel, duplicateModel } = useSceneStore.getState();
  const heightAt = useTerrainHeight();
  const [editing, setEditing] = useState<string | null>(null);

  return (
    <Section title={`모델 (${models.length})`}>
      {models.length === 0 && (
        <p className="text-xs text-slate-500">{isDev ? 'Rhino 에서 내보낸 GLB 파일을 3D 화면에 끌어다 놓으세요.' : '배치된 모델이 없습니다.'}</p>
      )}
      {models.map((m) => {
        const sel = m.id === selectedId;
        return (
          <div key={m.id} className={`rounded-md border p-2 ${sel ? 'border-blue-500 bg-blue-50' : 'border-slate-200'}`}>
            <div className="flex items-center gap-2">
              {editing === m.id ? (
                <input
                  autoFocus
                  defaultValue={m.name}
                  className="flex-1 rounded border border-slate-300 px-1 text-sm"
                  onBlur={(e) => { updateModel(m.id, { name: e.target.value || m.name }); setEditing(null); }}
                  onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setEditing(null); }}
                />
              ) : (
                <button type="button" className="flex-1 truncate text-left font-medium" onClick={() => select(sel ? null : m.id)} onDoubleClick={() => isDev && setEditing(m.id)} title={m.file}>
                  {m.name}
                </button>
              )}
              <input type="checkbox" checked={m.visible} onChange={(e) => updateModel(m.id, { visible: e.target.checked })} title="표시" className="accent-blue-600" disabled={!isDev} />
            </div>
            {sceneErrors[`model:${m.id}`] && (
              <p className="mt-1 rounded border border-amber-300 bg-amber-50 p-1 text-xs text-amber-900">{sceneErrors[`model:${m.id}`]}</p>
            )}
            {sel && (
              <div className="mt-2 flex flex-col gap-1 text-xs text-slate-600">
                <div className="tabular-nums">
                  위치 x {m.position[0].toFixed(1)} · y {m.position[1].toFixed(1)} · z {m.position[2].toFixed(1)} · 회전 {((m.rotationY * 180) / Math.PI).toFixed(0)}° · 크기 ×{m.scale.toFixed(2)}
                </div>
                {isDev && (
                  <Slider
                    label="회전 (기즈모 E 로도 가능)"
                    value={yawDegrees(m.rotationY)}
                    min={-180}
                    max={180}
                    onChange={(d) => updateModel(m.id, { rotationY: (d * Math.PI) / 180 })}
                    format={(v) => `${v}°`}
                  />
                )}
                {isDev && (
                  <div className="flex flex-wrap gap-1">
                    <Button size="sm" onClick={() => updateModel(m.id, groundModel(m, heightAt, getModelBounds(m.id)?.min.y ?? 0))}>지면에 놓기</Button>
                    <Button size="sm" onClick={() => updateModel(m.id, { rotationY: 0, scale: 1 })}>회전·크기 초기화</Button>
                    <Button size="sm" onClick={() => duplicateModel(m.id)}>복제</Button>
                    <Button size="sm" variant="danger" onClick={() => removeModel(m.id)}>삭제</Button>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </Section>
  );
}
