import { useMemo } from 'react';
import { BufferGeometry, Path, Shape, ShapeGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { LayerCollection } from '@/shared/types';
import { sampleHeight, type TerrainGrid } from '@/shared/terrain';
import { useSceneStore } from '@/core/store';

interface Props {
  features: LayerCollection | undefined;
  terrain: TerrainGrid | null;
  color: string;
  /** 지형 위로 띄우는 높이(m). z-fighting 방지 */
  offset: number;
  visible: boolean;
  opacity?: number;
}

export function drapedGeometry(features: LayerCollection, terrain: TerrainGrid | null, offset: number): BufferGeometry | null {
  const parts: BufferGeometry[] = [];
  for (const f of features.features) {
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [];
    for (const rings of polys) {
      if (rings[0].length < 4) continue;
      const shape = new Shape(rings[0].map(([x, y]) => ({ x, y }) as never));
      for (const h of rings.slice(1)) shape.holes.push(new Path(h.map(([x, y]) => ({ x, y }) as never)));
      const g = new ShapeGeometry(shape);
      // ShapeGeometry 는 XY 평면 → (x, y) 를 (x, 높이, -y) 로
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i);
        pos.setXYZ(i, x, (terrain ? sampleHeight(terrain, x, y) : 0) + offset, -y);
      }
      g.deleteAttribute('uv');
      g.deleteAttribute('normal');
      parts.push(g);
    }
  }
  if (parts.length === 0) return null;
  const merged = mergeGeometries(parts, false);
  merged?.computeVertexNormals();
  return merged;
}

/** 도로·수계·필지 같은 면 레이어를 지형 위에 얇게 덮는다. */
export function DrapedPolygons({ features, terrain, color, offset, visible, opacity = 1 }: Props) {
  const geometry = useMemo(() => (features ? drapedGeometry(features, terrain, offset) : null), [features, terrain, offset]);
  if (!geometry || !visible) return null;
  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial color={color} roughness={1} transparent={opacity < 1} opacity={opacity} />
    </mesh>
  );
}

export function GroundLayers() {
  const data = useSceneStore((s) => s.data);
  const terrain = useSceneStore((s) => s.terrain);
  const vis = useSceneStore((s) => s.layerVisible);
  return (
    <>
      <DrapedPolygons features={data?.roads} terrain={terrain} color="#7a7a7a" offset={0.3} visible={vis.roads} />
      <DrapedPolygons features={data?.water} terrain={terrain} color="#6fa8dc" offset={0.2} visible={vis.water} />
      <DrapedPolygons features={data?.parcels} terrain={terrain} color="#c9b458" offset={0.1} visible={vis.parcels} opacity={0.35} />
    </>
  );
}
