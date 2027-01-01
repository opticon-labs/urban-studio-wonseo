import { describe, expect, test } from 'vitest';
import { useSceneStore } from '../../src/core/store';
import { emptyScene } from '../../src/shared/types';
import { clampIndex, keyToAction, parsePresentFlag, withPresentFlag } from '../../src/plugins/present/present';
import { applyStepToStore } from '../../src/plugins/present/apply';

describe('parsePresentFlag', () => {
  test('?present 와 ?present=1 은 켜짐, 비슷한 이름은 아님', () => {
    expect(parsePresentFlag('?present')).toBe(true);
    expect(parsePresentFlag('?a=1&present=1')).toBe(true);
    expect(parsePresentFlag('?present=0')).toBe(false);
    expect(parsePresentFlag('?presentation=1')).toBe(false);
    expect(parsePresentFlag('')).toBe(false);
  });
});

describe('withPresentFlag', () => {
  test('켜면 present=1 을 붙이고 끄면 뗀다 (다른 파라미터·해시 유지)', () => {
    expect(withPresentFlag('http://localhost:5173/?a=1#x', true)).toBe('http://localhost:5173/?a=1&present=1#x');
    expect(withPresentFlag('http://localhost:5173/?a=1&present=1', false)).toBe('http://localhost:5173/?a=1');
    expect(withPresentFlag('http://localhost:5173/?present=1', false)).toBe('http://localhost:5173/');
    expect(withPresentFlag('http://localhost:5173/?present=1', true)).toBe('http://localhost:5173/?present=1');
  });
});

describe('keyToAction', () => {
  test('키를 발표 동작으로', () => {
    for (const k of ['ArrowRight', ' ', 'PageDown']) expect(keyToAction(k)).toBe('next');
    for (const k of ['ArrowLeft', 'PageUp']) expect(keyToAction(k)).toBe('prev');
    expect(keyToAction('Home')).toBe('first');
    expect(keyToAction('End')).toBe('last');
    expect(keyToAction('Escape')).toBe('exit');
    expect(keyToAction('3')).toEqual({ goto: 2 });
    expect(keyToAction('0')).toBeNull();
    expect(keyToAction('x')).toBeNull();
  });
});

describe('clampIndex', () => {
  test('범위 안으로', () => {
    expect(clampIndex(-1, 3)).toBe(0);
    expect(clampIndex(5, 3)).toBe(2);
    expect(clampIndex(1, 3)).toBe(1);
    expect(clampIndex(0, 0)).toBe(0);
  });
});

describe('applyStepToStore', () => {
  const view = { position: [5, 5, 5] as [number, number, number], target: [0, 0, 0] as [number, number, number] };
  const reset = () => {
    const st = useSceneStore.getState();
    st.setScene(emptyScene());
    st.setCompareBefore(false);
    st.setCamera(null);
  };

  test('카메라·전/후·태양을 적용하고, 저장된 상태였다면 dirty 를 다시 false 로 돌린다', () => {
    reset();
    const calls: unknown[] = [];
    useSceneStore.getState().setCamera({ getView: () => view, setView: (v, ms) => calls.push([v, ms]) });
    applyStepToStore({ id: 's1', title: 't', body: '', view, compare: 'before', sun: { date: '2027-12-21', hour: 10 } }, 1500);
    const st = useSceneStore.getState();
    expect(calls).toEqual([[view, 1500]]);
    expect(st.compareBefore).toBe(true);
    expect(st.scene.plugins.shadow).toEqual({ date: '2027-12-21', hour: 10 });
    expect(st.dirty).toBe(false);
  });

  test('compare·sun 이 없으면 그대로 두고, 이미 dirty 였으면 dirty 유지', () => {
    reset();
    useSceneStore.getState().setCompareBefore(true);
    useSceneStore.getState().setPluginState('shadow', { hour: 9 });
    expect(useSceneStore.getState().dirty).toBe(true);
    applyStepToStore({ id: 's2', title: 't', body: '', view }, 0);
    const st = useSceneStore.getState();
    expect(st.compareBefore).toBe(true);
    expect(st.scene.plugins.shadow).toEqual({ hour: 9 });
    expect(st.dirty).toBe(true);
  });

  test('bookmark 참조는 scene 북마크에서 뷰를 찾고, 없으면 카메라를 건드리지 않는다', () => {
    reset();
    const calls: unknown[] = [];
    useSceneStore.getState().setCamera({ getView: () => view, setView: (v) => calls.push(v) });
    useSceneStore.getState().addBookmark({ id: 'bm1', name: '남측', position: [1, 1, 1], target: [0, 0, 0] });
    applyStepToStore({ id: 's3', title: 't', body: '', bookmark: '남측' }, 0);
    applyStepToStore({ id: 's4', title: 't', body: '', bookmark: '없음' }, 0);
    expect(calls).toEqual([{ position: [1, 1, 1], target: [0, 0, 0] }]);
  });
});
