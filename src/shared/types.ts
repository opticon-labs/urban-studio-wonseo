/** 변환기가 쓰고 앱이 읽는 데이터 계약. 바꾸면 양쪽을 함께 고칠 것. */
import type { FeatureCollection, Geometry } from 'geojson';

export interface BBox { minX: number; minY: number; maxX: number; maxY: number }

export type LayerName = 'buildings' | 'roads' | 'water' | 'parcels' | 'contours';

export interface SiteManifest {
  version: 1;
  generatedAt: string;
  sources: string[];
  crs: { wkt: string };
  /** 로컬 좌표 원점의 TM 좌표와 위경도 */
  origin: { E: number; N: number; lat: number; lon: number };
  /** 로컬 좌표 bbox */
  bbox: BBox;
  floorHeight: number;
  terrain: {
    file: 'terrain.bin';
    originX: number; originY: number; cols: number; rows: number; res: number;
    minZ: number; maxZ: number; flat: boolean;
  };
  layers: Record<LayerName, string>;
  counts: Record<string, number>;
  warnings: string[];
}

/** 건물 피처 속성(원 속성 + 계산값) */
export interface BuildingProps {
  ufid: string;
  floors: number;
  height: number;
  baseZ: number;
  [key: string]: unknown;
}

export type LayerCollection = FeatureCollection<Geometry, Record<string, unknown>>;

/** three.js 좌표계 [x, y(위), z] */
export type Vec3 = [number, number, number];

export interface PlacedModel {
  id: string;
  name: string;
  /** public/ 기준 경로, 예: models/pavilion.glb */
  file: string;
  position: Vec3;
  rotationY: number;
  scale: number;
  visible: boolean;
}

export interface Bookmark {
  id: string;
  name: string;
  position: Vec3;
  target: Vec3;
}

export interface SceneFile {
  version: 1;
  models: PlacedModel[];
  /** 철거한 건물 UFID */
  demolished: string[];
  bookmarks: Bookmark[];
  disabledPlugins: string[];
  plugins: Record<string, unknown>;
}

export function emptyScene(): SceneFile {
  return { version: 1, models: [], demolished: [], bookmarks: [], disabledPlugins: [], plugins: {} };
}
