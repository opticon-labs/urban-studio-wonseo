import { beforeEach, describe, expect, test } from 'vitest';
import { useSceneStore, visibleDemolished } from '../../src/core/store';
import { emptyScene } from '../../src/shared/types';

const model = (id: string) => ({ id, name: id, file: `models/${id}.glb`, position: [0, 0, 0] as [number, number, number], rotationY: 0, scale: 1, visible: true });

beforeEach(() => {
  useSceneStore.getState().setScene(emptyScene());
  useSceneStore.getState().markSaved();
});

describe('scene store', () => {
  test('addModel 은 모델을 추가하고 dirty 로 만든다', () => {
    useSceneStore.getState().addModel(model('a'));
    const s = useSceneStore.getState();
    expect(s.scene.models).toHaveLength(1);
    expect(s.dirty).toBe(true);
  });

  test('updateModel / removeModel / duplicateModel', () => {
    const st = useSceneStore.getState();
    st.addModel(model('a'));
    st.updateModel('a', { rotationY: 1.5 });
    expect(useSceneStore.getState().scene.models[0].rotationY).toBe(1.5);
    st.duplicateModel('a');
    expect(useSceneStore.getState().scene.models).toHaveLength(2);
    expect(useSceneStore.getState().scene.models[1].id).not.toBe('a');
    st.removeModel('a');
    expect(useSceneStore.getState().scene.models).toHaveLength(1);
  });

  test('demolish 는 중복 없이 기록하고 restore 로 되돌린다', () => {
    const st = useSceneStore.getState();
    st.demolish('x');
    st.demolish('x');
    expect(useSceneStore.getState().scene.demolished).toEqual(['x']);
    st.restore('x');
    expect(useSceneStore.getState().scene.demolished).toEqual([]);
  });

  test('markSaved 는 dirty 를 끈다', () => {
    useSceneStore.getState().addModel(model('a'));
    useSceneStore.getState().markSaved();
    expect(useSceneStore.getState().dirty).toBe(false);
  });

  test('setPluginState 는 scene.plugins 에 병합한다', () => {
    useSceneStore.getState().setPluginState('shadow', { hour: 14 });
    useSceneStore.getState().setPluginState('shadow', { date: '2027-06-21' });
    expect(useSceneStore.getState().scene.plugins.shadow).toEqual({ hour: 14, date: '2027-06-21' });
    expect(useSceneStore.getState().dirty).toBe(true);
  });

  test('setPluginEnabled 는 disabledPlugins 를 토글한다', () => {
    useSceneStore.getState().setPluginEnabled('tour', false);
    expect(useSceneStore.getState().scene.disabledPlugins).toEqual(['tour']);
    useSceneStore.getState().setPluginEnabled('tour', true);
    expect(useSceneStore.getState().scene.disabledPlugins).toEqual([]);
  });

  test('visibleDemolished: 전/후 비교의 "전"이면 철거 건물을 다시 보여준다', () => {
    useSceneStore.getState().demolish('x');
    useSceneStore.getState().setCompareBefore(true);
    expect(visibleDemolished(useSceneStore.getState()).size).toBe(0);
    useSceneStore.getState().setCompareBefore(false);
    expect(visibleDemolished(useSceneStore.getState())).toEqual(new Set(['x']));
  });

  test('북마크 추가·이동·삭제', () => {
    const st = useSceneStore.getState();
    const bm = (id: string) => ({ id, name: id, position: [0, 0, 0] as [number, number, number], target: [0, 0, 0] as [number, number, number] });
    st.addBookmark(bm('a'));
    st.addBookmark(bm('b'));
    st.moveBookmark('b', -1);
    expect(useSceneStore.getState().scene.bookmarks.map((b) => b.id)).toEqual(['b', 'a']);
    st.removeBookmark('a');
    expect(useSceneStore.getState().scene.bookmarks).toHaveLength(1);
  });
});

describe('plugin defaults', () => {
  test('setPluginEnabled(true) 는 plugins[id] 를 만들어 "건드렸음"을 남긴다', () => {
    useSceneStore.getState().setPluginEnabled('example', true);
    expect(useSceneStore.getState().scene.plugins.example).toEqual({});
  });

  test('applyPluginDefaults: 기본 꺼짐 플러그인은 건드리지 않았을 때만 꺼진다', async () => {
    const { applyPluginDefaults } = await import('../../src/core/loaders/loadSite');
    const fresh = applyPluginDefaults(emptyScene());
    expect(fresh.disabledPlugins).toContain('example');
    const touched = applyPluginDefaults({ ...emptyScene(), plugins: { example: {} } });
    expect(touched.disabledPlugins).not.toContain('example');
  });
});

describe('presenting', () => {
  test('setPresenting 은 scene 을 건드리지 않고 dirty 도 바꾸지 않는다', () => {
    const st = useSceneStore.getState();
    expect(st.presenting).toBe(false);
    st.setPresenting(true);
    expect(useSceneStore.getState().presenting).toBe(true);
    expect(useSceneStore.getState().dirty).toBe(false);
    useSceneStore.getState().setPresenting(false);
  });
});
