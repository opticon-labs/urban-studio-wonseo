/**
 * 앱 전역 상태(zustand). scene 을 바꾸는 모든 액션은 dirty=true 로 만든다.
 * 플러그인은 이 스토어를 직접 쓰기보다 src/core/hooks 의 훅을 쓰는 걸 권장.
 */
import { create } from 'zustand';
import { parsePresentFlag } from '@/plugins/present/present';
import type { TerrainGrid } from '@/shared/terrain';
import {
  emptyScene,
  type Bookmark,
  type LayerCollection,
  type LayerName,
  type PlacedModel,
  type SceneFile,
  type SiteManifest,
  type Vec3,
} from '@/shared/types';

export type TransformMode = 'translate' | 'rotate' | 'scale';

export interface CameraView { position: Vec3; target: Vec3 }

export interface CameraApi {
  getView(): CameraView;
  setView(view: CameraView, animateMs?: number): void;
}

export interface SiteData {
  buildings: LayerCollection;
  roads: LayerCollection;
  water: LayerCollection;
  parcels: LayerCollection;
  contours: LayerCollection;
}

export interface SceneState {
  site: SiteManifest | null;
  data: SiteData | null;
  terrain: TerrainGrid | null;
  loadError: string | null;
  scene: SceneFile;
  dirty: boolean;
  selectedId: string | null;
  selectedBuilding: string | null;
  transformMode: TransformMode;
  layerVisible: Record<LayerName, boolean>;
  compareBefore: boolean;
  sunDirection: Vec3;
  camera: CameraApi | null;
  screenshot: (() => Promise<Blob>) | null;
  /** 기즈모 드래그 중에는 지형 클릭으로 선택이 풀리지 않게 */
  gizmoDragging: boolean;
  /** 발표 모드(`?present`). 헤더·사이드바를 숨기고 플러그인 Overlay 만 보인다. */
  presenting: boolean;
  /** Canvas 안 조각별 오류(키: `model:<id>` 또는 `plugin:<id>`). 페이지는 살아 있고 패널에 안내만 띄운다. */
  sceneErrors: Record<string, string>;

  setSiteData(site: SiteManifest, data: SiteData, terrain: TerrainGrid): void;
  setLoadError(msg: string): void;
  setScene(scene: SceneFile): void;
  addModel(m: PlacedModel): void;
  updateModel(id: string, patch: Partial<PlacedModel>): void;
  removeModel(id: string): void;
  duplicateModel(id: string): void;
  select(id: string | null): void;
  selectBuilding(ufid: string | null): void;
  setTransformMode(mode: TransformMode): void;
  demolish(ufid: string): void;
  restore(ufid: string): void;
  addBookmark(b: Bookmark): void;
  updateBookmark(id: string, patch: Partial<Bookmark>): void;
  removeBookmark(id: string): void;
  moveBookmark(id: string, dir: -1 | 1): void;
  setPluginState(id: string, patch: Record<string, unknown>): void;
  setPluginEnabled(id: string, on: boolean): void;
  markSaved(): void;
  setSun(dir: Vec3): void;
  setLayerVisible(layer: LayerName, on: boolean): void;
  setCompareBefore(on: boolean): void;
  setCamera(api: CameraApi | null): void;
  setScreenshot(fn: (() => Promise<Blob>) | null): void;
  setGizmoDragging(on: boolean): void;
  setSceneError(key: string, message: string | null): void;
  setPresenting(on: boolean): void;
}

export const newId = () => Math.random().toString(36).slice(2, 10);

export const useSceneStore = create<SceneState>((set) => {
  const patchScene = (fn: (scene: SceneFile) => SceneFile) =>
    set((s) => ({ scene: fn(s.scene), dirty: true }));

  return {
    site: null,
    data: null,
    terrain: null,
    loadError: null,
    scene: emptyScene(),
    dirty: false,
    selectedId: null,
    selectedBuilding: null,
    transformMode: 'translate',
    layerVisible: { buildings: true, roads: true, water: true, parcels: true, contours: false },
    compareBefore: false,
    sunDirection: [0.4, 0.8, 0.3],
    camera: null,
    screenshot: null,
    gizmoDragging: false,
    presenting: parsePresentFlag(globalThis.location?.search ?? ''),
    sceneErrors: {},

    setSiteData: (site, data, terrain) => set({ site, data, terrain, loadError: null }),
    setLoadError: (loadError) => set({ loadError }),
    setScene: (scene) => set({ scene, dirty: false }),
    addModel: (m) => patchScene((sc) => ({ ...sc, models: [...sc.models, m] })),
    updateModel: (id, patch) =>
      patchScene((sc) => ({ ...sc, models: sc.models.map((m) => (m.id === id ? { ...m, ...patch } : m)) })),
    removeModel: (id) =>
      set((s) => ({
        scene: { ...s.scene, models: s.scene.models.filter((m) => m.id !== id) },
        dirty: true,
        selectedId: s.selectedId === id ? null : s.selectedId,
      })),
    duplicateModel: (id) =>
      patchScene((sc) => {
        const src = sc.models.find((m) => m.id === id);
        if (!src) return sc;
        const copy: PlacedModel = {
          ...src,
          id: newId(),
          name: `${src.name} 복사본`,
          position: [src.position[0] + 5, src.position[1], src.position[2] + 5],
        };
        return { ...sc, models: [...sc.models, copy] };
      }),
    select: (selectedId) => set((s) => ({ selectedId, selectedBuilding: selectedId ? null : s.selectedBuilding })),
    selectBuilding: (selectedBuilding) => set((s) => ({ selectedBuilding, selectedId: selectedBuilding ? null : s.selectedId })),
    setTransformMode: (transformMode) => set({ transformMode }),
    demolish: (ufid) =>
      patchScene((sc) => (sc.demolished.includes(ufid) ? sc : { ...sc, demolished: [...sc.demolished, ufid] })),
    restore: (ufid) => patchScene((sc) => ({ ...sc, demolished: sc.demolished.filter((u) => u !== ufid) })),
    addBookmark: (b) => patchScene((sc) => ({ ...sc, bookmarks: [...sc.bookmarks, b] })),
    updateBookmark: (id, patch) =>
      patchScene((sc) => ({ ...sc, bookmarks: sc.bookmarks.map((b) => (b.id === id ? { ...b, ...patch } : b)) })),
    removeBookmark: (id) => patchScene((sc) => ({ ...sc, bookmarks: sc.bookmarks.filter((b) => b.id !== id) })),
    moveBookmark: (id, dir) =>
      patchScene((sc) => {
        const i = sc.bookmarks.findIndex((b) => b.id === id);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= sc.bookmarks.length) return sc;
        const arr = [...sc.bookmarks];
        [arr[i], arr[j]] = [arr[j], arr[i]];
        return { ...sc, bookmarks: arr };
      }),
    setPluginState: (id, patch) =>
      patchScene((sc) => ({
        ...sc,
        plugins: { ...sc.plugins, [id]: { ...((sc.plugins[id] as Record<string, unknown>) ?? {}), ...patch } },
      })),
    setPluginEnabled: (id, on) =>
      patchScene((sc) => ({
        ...sc,
        // 켜면 plugins[id] 를 만들어 "사용자가 건드린 플러그인"으로 표시(기본 꺼짐 플러그인이 다시 꺼지지 않게)
        plugins: on && !(id in sc.plugins) ? { ...sc.plugins, [id]: {} } : sc.plugins,
        disabledPlugins: on ? sc.disabledPlugins.filter((p) => p !== id) : sc.disabledPlugins.includes(id) ? sc.disabledPlugins : [...sc.disabledPlugins, id],
      })),
    markSaved: () => set({ dirty: false }),
    setSun: (sunDirection) => set({ sunDirection }),
    setLayerVisible: (layer, on) => set((s) => ({ layerVisible: { ...s.layerVisible, [layer]: on } })),
    setCompareBefore: (compareBefore) => set({ compareBefore }),
    setCamera: (camera) => set({ camera }),
    setScreenshot: (screenshot) => set({ screenshot }),
    setGizmoDragging: (gizmoDragging) => set({ gizmoDragging }),
    setSceneError: (key, message) =>
      set((s) => {
        const next = { ...s.sceneErrors };
        if (message) next[key] = message; else delete next[key];
        return { sceneErrors: next };
      }),
    setPresenting: (presenting) => set({ presenting }),
  };
});

/** 실제로 화면에서 빼야 할 철거 건물. 전/후 비교의 "전"이면 비어 있다. */
export function visibleDemolished(s: Pick<SceneState, 'scene' | 'compareBefore'>): Set<string> {
  return s.compareBefore ? new Set() : new Set(s.scene.demolished);
}

export const isDev = import.meta.env.DEV;
