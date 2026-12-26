/** 로컬 미터 좌표(x=동, y=북, z=높이) ↔ three.js(x=동, y=높이, z=-북) */
import type { Vec3 } from '@/shared/types';

export function localToThree([x, y, z]: Vec3): Vec3 {
  return [x, z, -y];
}

export function threeToLocal([x, y, z]: Vec3): Vec3 {
  return [x, -z, y];
}

/** public/ 기준 파일 경로 → 요청 URL. 한글·공백·괄호가 있어도 서버가 찾을 수 있게 인코딩한다. */
export function modelUrl(file: string): string {
  return '/' + file.split('/').map(encodeURIComponent).join('/');
}
