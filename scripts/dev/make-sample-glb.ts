/**
 * 의존성 없이 작은 GLB(색 있는 박스 6×3×4 m, 바닥 중심이 원점)를 만든다.
 * 샘플 씬과 테스트 픽스처용.  npx tsx scripts/dev/make-sample-glb.ts <출력경로>
 */
import { writeFileSync } from 'node:fs';

export function makeBoxGlb(w = 6, h = 3, d = 4, color = [0.85, 0.35, 0.25, 1]): Buffer {
  const x = w / 2, z = d / 2;
  // 6면 × 4정점(면마다 법선 다름)
  const faces: { n: number[]; v: number[][] }[] = [
    { n: [0, 0, 1], v: [[-x, 0, z], [x, 0, z], [x, h, z], [-x, h, z]] },
    { n: [0, 0, -1], v: [[x, 0, -z], [-x, 0, -z], [-x, h, -z], [x, h, -z]] },
    { n: [1, 0, 0], v: [[x, 0, z], [x, 0, -z], [x, h, -z], [x, h, z]] },
    { n: [-1, 0, 0], v: [[-x, 0, -z], [-x, 0, z], [-x, h, z], [-x, h, -z]] },
    { n: [0, 1, 0], v: [[-x, h, z], [x, h, z], [x, h, -z], [-x, h, -z]] },
    { n: [0, -1, 0], v: [[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z]] },
  ];
  const pos: number[] = [], nor: number[] = [], idx: number[] = [];
  faces.forEach((f, i) => {
    for (const v of f.v) { pos.push(...v); nor.push(...f.n); }
    const b = i * 4;
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  });
  const posBuf = Buffer.from(Float32Array.from(pos).buffer);
  const norBuf = Buffer.from(Float32Array.from(nor).buffer);
  const idxBuf = Buffer.from(Uint16Array.from(idx).buffer);
  const bin = Buffer.concat([posBuf, norBuf, idxBuf, Buffer.alloc((4 - (idxBuf.length % 4)) % 4)]);
  const json = {
    asset: { version: '2.0', generator: 'urban-studio-starter' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, name: 'SampleBox' }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1 }, indices: 2, material: 0 }] }],
    materials: [{ name: 'brick', pbrMetallicRoughness: { baseColorFactor: color, metallicFactor: 0, roughnessFactor: 0.8 } }],
    buffers: [{ byteLength: bin.length }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: posBuf.length, target: 34962 },
      { buffer: 0, byteOffset: posBuf.length, byteLength: norBuf.length, target: 34962 },
      { buffer: 0, byteOffset: posBuf.length + norBuf.length, byteLength: idxBuf.length, target: 34963 },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: pos.length / 3, type: 'VEC3', min: [-x, 0, -z], max: [x, h, z] },
      { bufferView: 1, componentType: 5126, count: nor.length / 3, type: 'VEC3' },
      { bufferView: 2, componentType: 5123, count: idx.length, type: 'SCALAR' },
    ],
  };
  let jsonBuf = Buffer.from(JSON.stringify(json), 'utf-8');
  jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc((4 - (jsonBuf.length % 4)) % 4, 0x20)]);
  const header = Buffer.alloc(12);
  header.write('glTF', 0, 'ascii'); header.writeUInt32LE(2, 4); header.writeUInt32LE(12 + 8 + jsonBuf.length + 8 + bin.length, 8);
  const jsonChunk = Buffer.alloc(8); jsonChunk.writeUInt32LE(jsonBuf.length, 0); jsonChunk.write('JSON', 4, 'ascii');
  const binChunk = Buffer.alloc(8); binChunk.writeUInt32LE(bin.length, 0); binChunk.write('BIN\0', 4, 'ascii');
  return Buffer.concat([header, jsonChunk, jsonBuf, binChunk, bin]);
}

const out = process.argv[2];
if (out) { writeFileSync(out, makeBoxGlb()); console.log(`→ ${out}`); }
