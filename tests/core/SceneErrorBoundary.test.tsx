// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { SceneErrorBoundary } from '../../src/core/scene/SceneErrorBoundary';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function Thrower(): null {
  throw new Error('Could not load models/없는파일.glb: 404');
}

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  vi.spyOn(console, 'error').mockImplementation(() => {}); // React 가 경계 오류를 콘솔에 찍는 것 억제
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.restoreAllMocks();
});

describe('SceneErrorBoundary', () => {
  test('자식이 던진 오류를 잡아 onError 로 알리고, 형제는 계속 렌더된다', () => {
    const onError = vi.fn();
    act(() => {
      root.render(
        <div>
          <span id="sibling">살아있음</span>
          <SceneErrorBoundary onError={onError}>
            <Thrower />
          </SceneErrorBoundary>
        </div>,
      );
    });
    expect(container.querySelector('#sibling')?.textContent).toBe('살아있음');
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0][0]).toMatch(/없는파일\.glb/);
  });

  test('오류가 없으면 자식을 그대로 렌더한다', () => {
    act(() => {
      root.render(
        <SceneErrorBoundary onError={() => {}}>
          <i id="ok">ok</i>
        </SceneErrorBoundary>,
      );
    });
    expect(container.querySelector('#ok')).not.toBeNull();
  });

  test('resetKey 가 바뀌면 다시 자식을 렌더해 본다', () => {
    let shouldThrow = true;
    function Maybe(): React.JSX.Element | null {
      if (shouldThrow) throw new Error('일시 오류');
      return <b id="recovered">복구</b>;
    }
    const onError = vi.fn();
    act(() => { root.render(<SceneErrorBoundary onError={onError} resetKey="a"><Maybe /></SceneErrorBoundary>); });
    expect(container.querySelector('#recovered')).toBeNull();
    shouldThrow = false;
    act(() => { root.render(<SceneErrorBoundary onError={onError} resetKey="b"><Maybe /></SceneErrorBoundary>); });
    expect(container.querySelector('#recovered')).not.toBeNull();
  });
});
