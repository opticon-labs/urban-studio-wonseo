import { expect, test } from 'vitest';
import { localToThree, threeToLocal, modelUrl } from '../../src/core/geo/coords';

test('로컬(E,N,높이) → three(x,y,z)', () => {
  expect(localToThree([1, 2, 3])).toEqual([1, 3, -2]);
});

test('왕복', () => {
  expect(threeToLocal(localToThree([5, -7, 2]))).toEqual([5, -7, 2]);
});

test('modelUrl 은 한글·공백·괄호를 인코딩한다', () => {
  expect(modelUrl('models/내 모델 (v2).glb')).toBe('/models/%EB%82%B4%20%EB%AA%A8%EB%8D%B8%20(v2).glb');
});
