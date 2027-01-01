import { describe, expect, test } from 'vitest';
import { Box3, Euler, Quaternion, Vector3 } from 'three';
import { decidePlacement, groundModel, yawDegrees, yawOf } from '../../src/core/editor/placement';

const bbox = { minX: -500, minY: -500, maxX: 500, maxY: 500 };

describe('decidePlacement', () => {
  test('camera 모드: 카메라 타깃 x,z 에 두고 모델 바닥이 지면에 닿게 y 보정', () => {
    const bounds = new Box3(new Vector3(-2, -1, -2), new Vector3(2, 3, 2));
    const r = decidePlacement('camera', bounds, [10, 0, 10], () => 5, bbox);
    expect(r.position).toEqual([10, 6, 10]);
    expect(r.warning).toBeUndefined();
  });

  test('asIs 모드: 원점 그대로, 대상지 범위 밖이면 경고', () => {
    const inside = new Box3(new Vector3(0, 0, 0), new Vector3(10, 5, 10));
    expect(decidePlacement('asIs', inside, [0, 0, 0], () => 0, bbox)).toEqual({ position: [0, 0, 0] });
    const outside = new Box3(new Vector3(3000, 0, 3000), new Vector3(3010, 5, 3010));
    const r = decidePlacement('asIs', outside, [0, 0, 0], () => 0, bbox);
    expect(r.position).toEqual([0, 0, 0]);
    expect(r.warning).toContain('대상지 범위 밖');
  });
});

describe('groundModel', () => {
  test('모델 바닥(boundsMinY×scale)이 지형 높이에 닿도록 y 를 맞춘다', () => {
    const m = { id: 'a', name: 'a', file: 'models/a.glb', position: [10, 99, -20] as [number, number, number], rotationY: 0, scale: 2, visible: true };
    const g = groundModel(m, () => 7, -1.5);
    expect(g.position).toEqual([10, 10, -20]);
  });
});

describe('yawOf / yawDegrees', () => {
  test('Y 회전 120° 를 뒤집히지 않고 읽는다 (XYZ 오일러는 60° 로 잘못 읽음)', () => {
    const q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), (120 * Math.PI) / 180);
    expect(new Euler().setFromQuaternion(q, 'XYZ').y).toBeCloseTo(Math.PI / 3, 5);
    expect(yawOf(q)).toBeCloseTo((2 * Math.PI) / 3, 5);
    const neg = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -2.5);
    expect(yawOf(neg)).toBeCloseTo(-2.5, 5);
  });
  test('라디안을 -180~180 정수 각도로 바꾼다', () => {
    expect(yawDegrees(0)).toBe(0);
    expect(yawDegrees(Math.PI / 2)).toBe(90);
    expect(yawDegrees(-Math.PI / 2)).toBe(-90);
    expect(yawDegrees((200 * Math.PI) / 180)).toBe(-160);
    expect(yawDegrees(-Math.PI)).toBe(-180);
  });
});
