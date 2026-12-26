import { Section } from '@/ui/Section';
import { Toggle } from '@/ui/Toggle';
import { useSceneStore } from '@/core/store';
import type { LayerName } from '@/shared/types';

const LAYERS: { key: LayerName; label: string }[] = [
  { key: 'buildings', label: '건물' },
  { key: 'roads', label: '도로' },
  { key: 'water', label: '하천·호소' },
  { key: 'parcels', label: '필지' },
  { key: 'contours', label: '등고선' },
];

export function LayersPanel() {
  const vis = useSceneStore((s) => s.layerVisible);
  const set = useSceneStore((s) => s.setLayerVisible);
  const site = useSceneStore((s) => s.site);
  return (
    <Section title="레이어" defaultOpen={false}>
      {LAYERS.map((l) => (
        <Toggle key={l.key} label={`${l.label} (${site?.counts[l.key] ?? 0})`} checked={vis[l.key]} onChange={(v) => set(l.key, v)} />
      ))}
      {site && (
        <p className="text-xs text-slate-500">
          원점 위도 {site.origin.lat.toFixed(5)}, 경도 {site.origin.lon.toFixed(5)} · 지형 {site.terrain.cols}×{site.terrain.rows} @ {site.terrain.res} m
          {site.terrain.flat && ' (평지)'}
        </p>
      )}
      {site?.warnings.map((w) => <p key={w} className="text-xs text-amber-700">⚠ {w}</p>)}
    </Section>
  );
}
