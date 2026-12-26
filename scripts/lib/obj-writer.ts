/** 단순 Wavefront OBJ/MTL 작성기. 정점 인덱스는 파트 간 누적(1-based). */
export interface ObjPart {
  name: string;
  material: string;
  positions: Float32Array;
  indices: Uint32Array;
}

export interface ObjLine {
  name: string;
  points: number[][]; // [x,y,z]
}

const MATERIALS: Record<string, string> = {
  terrain: '0.60 0.65 0.54',
  building: '0.85 0.83 0.80',
  road: '0.48 0.48 0.48',
  water: '0.44 0.66 0.86',
  parcel: '0.79 0.71 0.35',
};

export function writeObj(parts: ObjPart[], lines: ObjLine[], mtlName = 'context.mtl'): { obj: string; mtl: string } {
  const out: string[] = [`mtllib ${mtlName}`];
  let offset = 0;
  const used = new Set<string>();
  for (const p of parts) {
    out.push(`o ${p.name}`, `usemtl ${p.material}`);
    used.add(p.material);
    for (let i = 0; i < p.positions.length; i += 3) {
      out.push(`v ${fmt(p.positions[i])} ${fmt(p.positions[i + 1])} ${fmt(p.positions[i + 2])}`);
    }
    for (let i = 0; i < p.indices.length; i += 3) {
      out.push(`f ${p.indices[i] + 1 + offset} ${p.indices[i + 1] + 1 + offset} ${p.indices[i + 2] + 1 + offset}`);
    }
    offset += p.positions.length / 3;
  }
  for (const l of lines) {
    out.push(`o ${l.name}`);
    for (const [x, y, z] of l.points) out.push(`v ${fmt(x)} ${fmt(y)} ${fmt(z)}`);
    out.push('l ' + l.points.map((_, i) => offset + i + 1).join(' '));
    offset += l.points.length;
  }
  const mtl = [...used].map((m) => `newmtl ${m}\nKd ${MATERIALS[m] ?? '0.8 0.8 0.8'}\n`).join('\n');
  return { obj: out.join('\n') + '\n', mtl };
}

function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(3).replace(/\.?0+$/, '');
}
