import { useMemo } from 'react';
import { BufferAttribute, BufferGeometry } from 'three';
import { useSceneStore } from '@/core/store';

/** 등고선 오버레이(기본 꺼짐). */
export function ContourLines() {
  const data = useSceneStore((s) => s.data);
  const visible = useSceneStore((s) => s.layerVisible.contours);
  const geometry = useMemo(() => {
    if (!data) return null;
    const pts: number[] = [];
    for (const f of data.contours.features) {
      const z = Number(f.properties?.z ?? 0) + 0.3;
      const lines = f.geometry.type === 'MultiLineString' ? f.geometry.coordinates : f.geometry.type === 'LineString' ? [f.geometry.coordinates] : [];
      for (const line of lines) {
        for (let i = 0; i + 1 < line.length; i++) {
          pts.push(line[i][0], z, -line[i][1], line[i + 1][0], z, -line[i + 1][1]);
        }
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(Float32Array.from(pts), 3));
    return g;
  }, [data]);
  if (!geometry || !visible) return null;
  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial color="#5c6b4a" transparent opacity={0.7} />
    </lineSegments>
  );
}
