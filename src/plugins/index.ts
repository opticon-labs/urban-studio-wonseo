/** src/plugins/<id>/index.tsx 를 전부 모아 order 순으로 정렬한 레지스트리. 수정할 필요 없음. */
import type { PluginDef } from './types';

const modules = import.meta.glob<{ default: PluginDef }>('./*/index.tsx', { eager: true });

export const plugins: PluginDef[] = Object.values(modules)
  .map((m) => m.default)
  .filter((p): p is PluginDef => Boolean(p && p.id))
  .sort((a, b) => a.order - b.order);

const ids = new Set<string>();
for (const p of plugins) {
  if (ids.has(p.id)) throw new Error(`플러그인 id 가 중복됩니다: ${p.id}`);
  ids.add(p.id);
}

export type { PluginDef } from './types';
export { definePlugin } from './types';
