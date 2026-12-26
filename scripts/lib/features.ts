/** GeoJSON Feature 배열에 대한 순수 변환(평행이동·크롭·중복제거·bbox). */
import type { Feature, Geometry, Position } from 'geojson';

type Coords = Position | Coords[];

function mapCoords(c: Coords, fn: (p: Position) => Position): Coords {
  if (typeof c[0] === 'number') return fn(c as Position);
  return (c as Coords[]).map((x) => mapCoords(x, fn));
}

function eachCoord(c: Coords, fn: (p: Position) => void): void {
  if (typeof c[0] === 'number') fn(c as Position);
  else for (const x of c as Coords[]) eachCoord(x, fn);
}

export function mapGeometry(g: Geometry, fn: (p: Position) => Position): Geometry {
  if (g.type === 'GeometryCollection') {
    return { ...g, geometries: g.geometries.map((x) => mapGeometry(x, fn)) };
  }
  return { ...g, coordinates: mapCoords(g.coordinates as Coords, fn) } as Geometry;
}

export function eachGeometryCoord(g: Geometry, fn: (p: Position) => void): void {
  if (g.type === 'GeometryCollection') g.geometries.forEach((x) => eachGeometryCoord(x, fn));
  else eachCoord(g.coordinates as Coords, fn);
}

export function translateFeature<F extends Feature>(f: F, E0: number, N0: number): F {
  return { ...f, geometry: mapGeometry(f.geometry, ([x, y, ...rest]) => [x - E0, y - N0, ...rest]) };
}

export function cropByRadius<F extends Feature>(fs: F[], radius: number): F[] {
  const r2 = radius * radius;
  return fs.filter((f) => {
    let keep = false;
    eachGeometryCoord(f.geometry, ([x, y]) => {
      if (!keep && x * x + y * y <= r2) keep = true;
    });
    return keep;
  });
}

export function dedupeByUfid<F extends Feature>(fs: F[]): F[] {
  const seen = new Set<string>();
  return fs.filter((f) => {
    const id = f.properties?.UFID;
    if (typeof id !== 'string' || id === '') return true;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

export interface BBox { minX: number; minY: number; maxX: number; maxY: number }

export function bboxOf(fs: Feature[]): BBox {
  const b: BBox = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const f of fs) {
    eachGeometryCoord(f.geometry, ([x, y]) => {
      if (x < b.minX) b.minX = x;
      if (x > b.maxX) b.maxX = x;
      if (y < b.minY) b.minY = y;
      if (y > b.maxY) b.maxY = y;
    });
  }
  return b;
}
