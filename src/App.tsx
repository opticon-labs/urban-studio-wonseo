import { useEffect } from 'react';
import { AppShell } from '@/ui/AppShell';
import { SceneRoot } from '@/core/scene/SceneRoot';
import { PlacedModels } from '@/core/scene/PlacedModels';
import { TransformGizmo } from '@/core/editor/TransformGizmo';
import { ModelDropZone } from '@/core/editor/ModelDropZone';
import { SaveControls } from '@/core/editor/SaveControls';
import { ModelsPanel } from '@/core/panels/ModelsPanel';
import { LayersPanel } from '@/core/panels/LayersPanel';
import { BuildingInfo } from '@/core/panels/BuildingInfo';
import { DemolishedPanel } from '@/core/panels/DemolishedPanel';
import { PluginsPanel } from '@/core/panels/PluginsPanel';
import { PluginPanels } from '@/plugins/PluginPanels';
import { PluginScenes } from '@/plugins/PluginScenes';
import { PluginOverlays } from '@/plugins/PluginOverlays';
import { ScreenshotBridge } from '@/core/scene/ScreenshotBridge';
import { loadScene, loadSite } from '@/core/loaders/loadSite';
import { useSceneStore } from '@/core/store';
import { plugins } from '@/plugins';

export default function App() {
  const loadError = useSceneStore((s) => s.loadError);
  const site = useSceneStore((s) => s.site);
  const presentingFlag = useSceneStore((s) => s.presenting);
  const disabledPlugins = useSceneStore((s) => s.scene.disabledPlugins);
  // Overlay 를 그릴 켜진 플러그인이 없으면(발표 플러그인을 껐거나 지움) 발표 모드로 들어가지 않는다 — 빠져나올 수 없는 빈 화면 방지
  const presenting = presentingFlag && plugins.some((p) => p.Overlay && !disabledPlugins.includes(p.id));

  useEffect(() => {
    void loadSite();
    void loadScene();
  }, []);

  return (
    <AppShell
      chrome={!presenting}
      toolbar={<SaveControls />}
      sidebar={
        <>
          <BuildingInfo />
          <ModelsPanel />
          <DemolishedPanel />
          <PluginPanels />
          <LayersPanel />
          <PluginsPanel />
        </>
      }
    >
      {loadError ? (
        <div className="absolute inset-0 flex items-center justify-center p-8">
          <pre className="whitespace-pre-wrap max-w-xl rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">{loadError}</pre>
        </div>
      ) : (
        <ModelDropZone>
          <SceneRoot>
            <PlacedModels />
            <TransformGizmo />
            <PluginScenes />
            <ScreenshotBridge />
          </SceneRoot>
          <PluginOverlays />
          {!site && <div className="absolute inset-0 flex items-center justify-center text-slate-500">대상지 불러오는 중…</div>}
        </ModelDropZone>
      )}
    </AppShell>
  );
}
