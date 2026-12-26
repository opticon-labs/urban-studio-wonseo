/**
 * 가장 작은 플러그인 예시. 새 플러그인을 만들 때 이 폴더를 복사해서 시작하세요.
 *  - id: 폴더 이름과 같게(영문 소문자)
 *  - Panel: 사이드바에 들어갈 UI. src/ui 의 Button/Slider/Toggle/Select 를 쓰면 보기 좋습니다.
 *  - Scene: 3D 안에 그릴 것(선택). react-three-fiber 문법 그대로.
 *  - 상태는 usePluginState 로 저장하면 scene.json 에 남아 배포에도 반영됩니다.
 */
import { definePlugin } from '@/plugins/types';
import { usePluginState } from '@/core/hooks/usePluginState';
import { useTerrainHeight } from '@/core/hooks/useTerrainHeight';
import { Slider } from '@/ui/Slider';

function Panel() {
  const [state, set] = usePluginState('example', { radius: 20 });
  return (
    <>
      <p className="text-xs text-slate-500">원점에 빨간 원을 그리는 예시입니다. 반지름을 바꾸고 저장해 보세요.</p>
      <Slider label="반지름" value={state.radius} min={5} max={100} onChange={(v) => set({ radius: v })} format={(v) => `${v} m`} />
    </>
  );
}

function Scene() {
  const [state] = usePluginState('example', { radius: 20 });
  const heightAt = useTerrainHeight();
  return (
    <mesh position={[0, heightAt(0, 0) + 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[state.radius - 1, state.radius, 64]} />
      <meshBasicMaterial color="#e5484d" />
    </mesh>
  );
}

export default definePlugin({ id: 'example', title: '예시 플러그인', order: 999, defaultEnabled: false, Panel, Scene });
