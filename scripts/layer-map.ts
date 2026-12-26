/**
 * 수치지도(국토지리정보원 v2) 파일명 코드 → 우리 레이어 매핑.
 * 다른 레이어를 추가하고 싶으면 이 표에 한 줄만 더하면 된다.
 *   N3A = 면, N3L = 선, N3P = 점 / A 교통, B 건물, E 수계, F 지형
 *   둘째 글자는 축척(1 = 1:1,000, 3 = 1:5,000, 5 = 1:25,000) — 어느 축척이든 읽는다.
 */
export type LayerKey = 'buildings' | 'roads' | 'roadCenter' | 'water' | 'contours' | 'spotHeights';

export const LAYER_MAP: { key: LayerKey; pattern: RegExp; label: string }[] = [
  { key: 'buildings', pattern: /^N\dA_B001/i, label: '건물' },
  { key: 'roads', pattern: /^N\dA_A001/i, label: '도로경계' },
  { key: 'roadCenter', pattern: /^N\dL_A002/i, label: '도로중심선' },
  { key: 'water', pattern: /^N\dA_E00[135]/i, label: '하천·호소' },
  { key: 'contours', pattern: /^N\dL_F001/i, label: '등고선' },
  { key: 'spotHeights', pattern: /^N\dP_F002/i, label: '표고점' },
];

/** 건물 속성에서 층수를 읽는 필드명 후보(앞에서부터 먼저 발견되는 것). */
export const FLOOR_FIELDS = ['층수', 'FLOOR', 'FLR', 'GRND_FLR'];
/** 등고선 높이 필드, 표고점 높이 필드 */
export const CONTOUR_Z_FIELDS = ['등고수치', 'CONT', 'ELEV', 'Z'];
export const SPOT_Z_FIELDS = ['수치', 'ELEV', 'Z'];

export function classifyFile(fileName: string): LayerKey | null {
  const base = fileName.replace(/^.*[\\/]/, '');
  return LAYER_MAP.find((m) => m.pattern.test(base))?.key ?? null;
}

/** 연속지적도 등 필지 레이어 판별(--extra 폴더용). */
export function isParcelLayer(fileName: string, fields: string[]): boolean {
  const base = fileName.replace(/^.*[\\/]/, '');
  if (/지적|LSMD|필지/i.test(base)) return true;
  return fields.some((f) => /^(PNU|JIBUN)$/i.test(f));
}
