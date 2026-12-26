import { Section } from '@/ui/Section';
import { useSceneStore } from '@/core/store';
import { plugins } from './index';

/** 켜진 플러그인의 Panel 을 사이드바 섹션으로 */
export function PluginPanels() {
  const disabled = useSceneStore((s) => s.scene.disabledPlugins);
  return (
    <>
      {plugins
        .filter((p) => p.Panel && !disabled.includes(p.id))
        .map((p) => {
          const Panel = p.Panel!;
          return (
            <Section key={p.id} title={p.title}>
              <Panel />
            </Section>
          );
        })}
    </>
  );
}
