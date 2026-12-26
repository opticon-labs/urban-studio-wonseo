/**
 * 그림자·일조: 날짜·시각을 고르면 대상지 위경도 기준 태양 위치로 조명이 움직인다.
 * 정량 일조시간 계산은 하지 않는다(학생 확장 과제로 적합).
 */
import { useEffect } from 'react';
import { definePlugin } from '@/plugins/types';
import { usePluginState } from '@/core/hooks/usePluginState';
import { useSunLight } from '@/core/hooks/useSunLight';
import { useSite } from '@/core/hooks/useSite';
import { Slider } from '@/ui/Slider';
import { Button } from '@/ui/Button';
import { formatHour, sunDirection, toDate } from './sun';

const DEFAULTS = { date: '2027-06-21', hour: 14 };

function Panel() {
  const [state, set] = usePluginState('shadow', DEFAULTS);
  const site = useSite();
  const dir = site ? sunDirection(toDate(state.date, state.hour), site.origin.lat, site.origin.lon) : null;
  const now = () => {
    const d = new Date();
    const kst = new Date(d.getTime() + 9 * 3600_000);
    set({ date: kst.toISOString().slice(0, 10), hour: Math.round((kst.getUTCHours() + kst.getUTCMinutes() / 60) * 4) / 4 });
  };
  return (
    <>
      <label className="flex items-center gap-2 text-xs text-slate-600">
        날짜
        <input type="date" value={state.date} onChange={(e) => e.target.value && set({ date: e.target.value })} className="flex-1 rounded border border-slate-300 px-1 py-0.5 text-sm" />
      </label>
      <Slider label="시각 (KST)" value={state.hour} min={0} max={24} step={0.25} onChange={(v) => set({ hour: v })} format={formatHour} />
      <div className="flex flex-wrap gap-1">
        <Button size="sm" onClick={now}>지금</Button>
        <Button size="sm" onClick={() => set({ date: `${state.date.slice(0, 4)}-06-21` })}>하지</Button>
        <Button size="sm" onClick={() => set({ date: `${state.date.slice(0, 4)}-12-21` })}>동지</Button>
        <Button size="sm" onClick={() => set({ date: `${state.date.slice(0, 4)}-03-21` })}>춘분</Button>
      </div>
      <p className="text-xs text-slate-500">
        {dir ? `태양 고도 ${(Math.asin(dir[1]) * 180 / Math.PI).toFixed(0)}°` : '밤입니다 (태양이 지평선 아래)'}
        {site && ` · 위도 ${site.origin.lat.toFixed(2)}`}
      </p>
    </>
  );
}

/** 상태가 바뀔 때마다 조명 방향 갱신 */
function Scene() {
  const [state] = usePluginState('shadow', DEFAULTS);
  const site = useSite();
  const { setDirection } = useSunLight();
  useEffect(() => {
    if (!site) return;
    const dir = sunDirection(toDate(state.date, state.hour), site.origin.lat, site.origin.lon);
    setDirection(dir ?? [0.3, -0.2, 0.3]);
  }, [state.date, state.hour, site, setDirection]);
  return null;
}

export default definePlugin({ id: 'shadow', title: '그림자·일조', order: 10, Panel, Scene });
