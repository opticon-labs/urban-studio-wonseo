import { useSceneStore } from '@/core/store';
import { plugins } from './index';
import { SceneErrorBoundary } from '@/core/scene/SceneErrorBoundary';

/** 켜진 플러그인의 Scene 을 Canvas 안에 */
export function PluginScenes() {
  const disabled = useSceneStore((s) => s.scene.disabledPlugins);
  const setSceneError = useSceneStore((s) => s.setSceneError);
  return (
    <>
      {plugins
        .filter((p) => p.Scene && !disabled.includes(p.id))
        .map((p) => {
          const Scene = p.Scene!;
          return (
            <SceneErrorBoundary key={p.id} onError={(msg) => setSceneError(`plugin:${p.id}`, `플러그인 "${p.title}"(${p.id}) 의 Scene 에서 오류가 나서 3D 에서 뺐습니다: ${msg.slice(0, 200)}`)}>
              <Scene />
            </SceneErrorBoundary>
          );
        })}
    </>
  );
}
