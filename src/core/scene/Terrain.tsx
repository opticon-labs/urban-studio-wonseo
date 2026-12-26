import { useMemo } from 'react';
import { BufferAttribute, BufferGeometry } from 'three';
import { useSceneStore } from '@/core/store';
import type { TerrainGrid } from '@/shared/terrain';

export const TERRAIN_COLOR = '#9aa58a';

export function terrainGeometry(grid: TerrainGrid): BufferGeometry {
  const { cols, rows, res, originX, originY, heights } = grid;
  const positions = new Float32Array(cols * rows * 3);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = (r * cols + c) * 3;
      positions[i] = originX + c * res;
      positions[i + 1] = heights[r * cols + c];
      positions[i + 2] = -(originY + r * res);
    }
  }
  const indices = new Uint32Array((cols - 1) * (rows - 1) * 6);
  let k = 0;
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c, b = a + 1, d = a + cols, e = d + 1;
      indices[k++] = a; indices[k++] = b; indices[k++] = d;
      indices[k++] = b; indices[k++] = e; indices[k++] = d;
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(positions, 3));
  g.setIndex(new BufferAttribute(indices, 1));
  g.computeVertexNormals();
  return g;
}

/** 드래그(카메라 회전)가 아니라 제자리 클릭일 때만 true */
export const isClick = (e: { delta: number }) => e.delta < 4;

/** 높이 격자 → 지형 메쉬. 빈 땅을 클릭하면 선택 해제. */
export function Terrain() {
  const terrain = useSceneStore((s) => s.terrain);
  const geometry = useMemo(() => (terrain ? terrainGeometry(terrain) : null), [terrain]);
  if (!geometry) return null;
  const deselect = (e: { delta: number }) => {
    const st = useSceneStore.getState();
    if (!isClick(e) || st.gizmoDragging) return;
    st.select(null);
    st.selectBuilding(null);
  };
  return (
    <mesh geometry={geometry} receiveShadow onClick={deselect} onPointerMissed={deselect}>
      <meshStandardMaterial color={TERRAIN_COLOR} roughness={1} metalness={0} />
    </mesh>
  );
}
