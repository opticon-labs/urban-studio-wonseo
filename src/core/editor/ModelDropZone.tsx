import { useCallback, useState, type ReactNode } from 'react';
import { Box3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { isDev, newId, useSceneStore } from '@/core/store';
import { devApi } from '@/core/dev/devApi';
import { useTerrainHeight } from '@/core/hooks/useTerrainHeight';
import { modelUrl } from '@/core/geo/coords';
import { PlaceDialog } from './PlaceDialog';
import { decidePlacement, type PlacementMode } from './placement';

interface Pending { file: string; name: string; bounds: Box3 }

/** 캔버스 위에 GLB 를 끌어다 놓으면 업로드 → 배치 다이얼로그 → scene 에 추가. 개발 서버에서만. */
export function ModelDropZone({ children }: { children: ReactNode }) {
  const [dragging, setDragging] = useState(false);
  const [queue, setQueue] = useState<Pending[]>([]);
  const [error, setError] = useState<string | null>(null);
  const addModel = useSceneStore((s) => s.addModel);
  const select = useSceneStore((s) => s.select);
  const heightAt = useTerrainHeight();

  const onDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (!isDev) { setError('모델 추가는 개발 서버(npm run dev)에서만 가능합니다.'); return; }
    const files = [...e.dataTransfer.files].filter((f) => /\.(glb|gltf)$/i.test(f.name));
    if (files.length === 0) { setError('GLB 파일만 놓을 수 있습니다.'); return; }
    for (const f of files) {
      try {
        const { file } = await devApi.uploadModel(f);
        const gltf = await new GLTFLoader().loadAsync(modelUrl(file));
        const bounds = new Box3().setFromObject(gltf.scene);
        setQueue((q) => [...q, { file, name: f.name.replace(/\.(glb|gltf)$/i, ''), bounds }]);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    }
  }, []);

  const current = queue[0];
  const confirm = (mode: PlacementMode) => {
    if (!current) return;
    const st = useSceneStore.getState();
    const target = st.camera?.getView().target ?? [0, 0, 0];
    const bbox = st.site?.bbox ?? { minX: -1e9, minY: -1e9, maxX: 1e9, maxY: 1e9 };
    const { position } = decidePlacement(mode, current.bounds, target, heightAt, bbox);
    const id = newId();
    addModel({ id, name: current.name, file: current.file, position, rotationY: 0, scale: 1, visible: true });
    select(id);
    setQueue((q) => q.slice(1));
  };

  return (
    <div
      className="absolute inset-0"
      onDragOver={(e) => { e.preventDefault(); if (!dragging) setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => void onDrop(e)}
    >
      {children}
      {dragging && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center border-4 border-dashed border-blue-500 bg-blue-500/10 text-lg font-semibold text-blue-700">
          GLB 파일을 여기에 놓으세요
        </div>
      )}
      {error && (
        <div className="absolute left-4 top-4 z-20 max-w-md rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800 shadow">
          {error}
          <button type="button" className="ml-3 underline" onClick={() => setError(null)}>닫기</button>
        </div>
      )}
      {current && (
        <PlaceDialog
          fileName={current.name}
          warning={(mode) => {
            const st = useSceneStore.getState();
            const bbox = st.site?.bbox ?? { minX: -1e9, minY: -1e9, maxX: 1e9, maxY: 1e9 };
            return decidePlacement(mode, current.bounds, st.camera?.getView().target ?? [0, 0, 0], heightAt, bbox).warning;
          }}
          onConfirm={confirm}
          onCancel={() => setQueue((q) => q.slice(1))}
        />
      )}
    </div>
  );
}
