import { useCallback } from 'react';
import { useSceneStore } from '@/core/store';

/**
 * 플러그인 상태를 scene.plugins[id] 에 저장/복원한다(저장·배포에 포함).
 *   const [state, set] = usePluginState('shadow', { hour: 14 });
 *   set({ hour: 9 });
 */
export function usePluginState<T extends Record<string, unknown>>(id: string, defaults: T): [T, (patch: Partial<T>) => void] {
  const saved = useSceneStore((s) => s.scene.plugins[id] as Partial<T> | undefined);
  const setPluginState = useSceneStore((s) => s.setPluginState);
  const set = useCallback((patch: Partial<T>) => setPluginState(id, patch), [id, setPluginState]);
  return [{ ...defaults, ...(saved ?? {}) }, set];
}
