import { useSceneStore } from '@/core/store';
import { SceneErrorBoundary } from '@/core/scene/SceneErrorBoundary';
import { plugins } from './index';

/**
 * 켜진 플러그인의 Overlay 를 캔버스 위에 겹친다.
 * 컨테이너는 클릭을 통과시키므로(pointer-events-none) 각 Overlay 의 카드에만 `pointer-events-auto` 를 준다.
 * Overlay 하나가 던진 오류는 그 조각만 빠지고 페이지는 산다(sceneErrors 에 `plugin:<id>` 로 표시).
 */
export function PluginOverlays() {
  const disabled = useSceneStore((s) => s.scene.disabledPlugins);
  const setSceneError = useSceneStore((s) => s.setSceneError);
  const list = plugins.filter((p) => p.Overlay && !disabled.includes(p.id));
  if (list.length === 0) return null;
  return (
    <div className="absolute inset-0 pointer-events-none">
      {list.map((p) => {
        const Overlay = p.Overlay!;
        return (
          <SceneErrorBoundary key={p.id} onError={(m) => setSceneError(`plugin:${p.id}`, `Overlay 오류: ${m}`)}>
            <Overlay />
          </SceneErrorBoundary>
        );
      })}
    </div>
  );
}
