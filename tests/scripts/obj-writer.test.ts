import { describe, expect, test } from 'vitest';
import { writeObj } from '../../scripts/lib/obj-writer';

describe('writeObj', () => {
  test('두 번째 파트의 면 인덱스는 첫 파트 정점 수만큼 오프셋된다', () => {
    const tri = { positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), indices: new Uint32Array([0, 1, 2]) };
    const { obj, mtl } = writeObj(
      [
        { name: 'a', material: 'terrain', ...tri },
        { name: 'b', material: 'building', ...tri },
      ],
      [{ name: 'road_1', points: [[0, 0, 0], [1, 0, 0], [2, 0, 0]] }],
    );
    const faces = obj.split('\n').filter((l) => l.startsWith('f '));
    expect(faces).toEqual(['f 1 2 3', 'f 4 5 6']);
    expect(obj).toContain('o a');
    expect(obj).toContain('usemtl building');
    expect(obj.split('\n').filter((l) => l.startsWith('l '))).toEqual(['l 7 8 9']);
    expect(mtl).toContain('newmtl terrain');
    expect(mtl).toContain('newmtl building');
    expect(obj.startsWith('mtllib context.mtl')).toBe(true);
  });
});
