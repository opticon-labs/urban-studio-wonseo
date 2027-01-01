/**
 * 플러그인 계약. src/plugins/<id>/index.tsx 에서 definePlugin(...) 을 default export 하면 자동 등록된다.
 *
 *   export default definePlugin({
 *     id: 'shadow', title: '그림자·일조', order: 10,
 *     Panel: () => <...>,   // 우측 사이드바 섹션 (선택)
 *     Scene: () => <...>,   // 3D 캔버스 안에 렌더 (선택)
 *     Overlay: () => <...>, // 캔버스 위 HTML (HUD·범례·발표 카드) (선택)
 *   });
 */
import type { ComponentType } from 'react';

export interface PluginDef {
  /** 영문 소문자 고유 id. scene.plugins[id] 에 상태가 저장된다. */
  id: string;
  /** 사이드바에 보이는 이름 */
  title: string;
  /** 정렬 순서(작을수록 위). 기본 100 */
  order: number;
  /** 처음부터 켜져 있는지. 기본 true */
  defaultEnabled: boolean;
  /** 사이드바 패널 */
  Panel?: ComponentType;
  /** Canvas 안에 그려질 것(three 오브젝트, 조명 조작 등) */
  Scene?: ComponentType;
  /** 캔버스 위에 겹쳐 그릴 HTML(absolute 컨테이너 안). 발표 카드·범례 등. */
  Overlay?: ComponentType;
}

export type PluginInput = Partial<PluginDef> & Pick<PluginDef, 'id' | 'title'>;

export function definePlugin(def: PluginInput): PluginDef {
  if (!def.id || !/^[a-z][a-z0-9_-]*$/.test(def.id)) {
    throw new Error(`플러그인 id 는 영문 소문자로 시작하는 짧은 이름이어야 합니다: "${def.id}"`);
  }
  return { order: 100, defaultEnabled: true, ...def };
}
