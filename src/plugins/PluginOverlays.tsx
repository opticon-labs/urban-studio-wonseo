import { useSceneStore } from '@/core/store';
import { plugins } from './index';

/**
 * 켜진 플러그인의 Overlay 를 캔버스 위에 겹친다.
 * 컨테이너는 클릭을 통과시키므로(pointer-events-none) 각 Overlay 의 카드에만 `pointer-events-auto` 를 준다.
 */
export function PluginOverlays() {
  const disabled = useSceneStore((s) => s.scene.disabledPlugins);
  const list = plugins.filter((p) => p.Overlay && !disabled.includes(p.id));
  if (list.length === 0) return null;
  return (
    <div className="absolute inset-0 pointer-events-none">
      {list.map((p) => {
        const Overlay = p.Overlay!;
        return <Overlay key={p.id} />;
      })}
    </div>
  );
}
