/**
 * 반경 분석(catchment): 배치한 첫 번째 모델에서 반경 R 안의 기존 건물 수와 연면적을 보여 주고, 3D 에 원을 그린다.
 * 수업 2회차 "에이전트에게 첫 요청" 의 결과물 예시. 계산은 catchment.ts(순수 함수), 테스트는 tests/plugins/catchment.test.ts.
 */
import { useMemo } from 'react';
import { definePlugin } from '@/plugins/types';
import { usePluginState } from '@/core/hooks/usePluginState';
import { useBuildings } from '@/core/hooks/useBuildings';
import { useTerrainHeight } from '@/core/hooks/useTerrainHeight';
import { useSceneStore } from '@/core/store';
import { threeToLocal } from '@/core/geo/coords';
import { Slider } from '@/ui/Slider';
import { summarizeCatchment } from './catchment';

const DEFAULTS = { radius: 300 };

function useCenter(): [number, number] | null {
  const first = useSceneStore((s) => s.scene.models.find((m) => m.visible !== false) ?? s.scene.models[0]);
  if (!first) return null;
  const [x, y] = threeToLocal(first.position);
  return [x, y];
}

function Panel() {
  const [state, set] = usePluginState('catchment', DEFAULTS);
  const { features, demolished } = useBuildings();
  const center = useCenter();
  const summary = useMemo(
    () => (center ? summarizeCatchment(features, demolished, center, state.radius) : null),
    [features, demolished, center, state.radius],
  );
  const fmt = (n: number) => Math.round(n).toLocaleString('ko-KR');
  return (
    <>
      <p className="text-xs text-slate-500">첫 번째 모델을 중심으로 반경 안의 기존 건물을 셉니다(철거한 건물 제외).</p>
      <Slider label="반경" value={state.radius} min={50} max={1000} step={10} onChange={(v) => set({ radius: v })} format={(v) => `${v} m`} />
      {!center && <p className="text-xs text-amber-700">모델을 먼저 배치하세요.</p>}
      {summary && (
        <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
          <dt className="text-slate-500">건물 수</dt><dd className="text-right font-medium">{fmt(summary.count)} 동</dd>
          <dt className="text-slate-500">바닥면적</dt><dd className="text-right font-medium">{fmt(summary.footprint)} ㎡</dd>
          <dt className="text-slate-500">연면적</dt><dd className="text-right font-medium">{fmt(summary.floorArea)} ㎡</dd>
        </dl>
      )}
    </>
  );
}

function Scene() {
  const [state] = usePluginState('catchment', DEFAULTS);
  const center = useCenter();
  const heightAt = useTerrainHeight();
  if (!center) return null;
  const [x, y] = center;
  return (
    <mesh position={[x, heightAt(x, -y) + 0.6, -y]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[state.radius - 1.5, state.radius, 128]} />
      <meshBasicMaterial color="#2563eb" transparent opacity={0.8} depthWrite={false} />
    </mesh>
  );
}

export default definePlugin({ id: 'catchment', title: '반경 분석', order: 40, defaultEnabled: true, Panel, Scene });
