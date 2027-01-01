import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { loadPresentation, usePresentStore } from '../../src/plugins/present/usePresentation';
import { emptyPresentation } from '../../src/shared/presentation';

const jsonResponse = (body: unknown, status = 200) =>
  ({ ok: status < 400, status, headers: new Headers({ 'content-type': 'application/json' }), json: async () => body }) as unknown as Response;

beforeEach(() => { usePresentStore.setState({ doc: emptyPresentation(), loaded: false, loadError: null, index: null, dirty: false }); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('loadPresentation', () => {
  test('구조가 깨진 파일은 앱을 죽이지 않고 정제된 문서 + loadError', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({ version: 1, title: '', steps: null })));
    await loadPresentation('/p1.json');
    const st = usePresentStore.getState();
    expect(st.loaded).toBe(true);
    expect(st.doc.steps).toEqual([]);
    expect(st.loadError).toContain('steps');
  });
  test('index.html 폴백(200, HTML)은 파일 없음으로 본다', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, headers: new Headers({ 'content-type': 'text/html' }), json: async () => { throw new Error('x'); } }) as unknown as Response));
    await loadPresentation('/p2.json');
    expect(usePresentStore.getState().loaded).toBe(true);
    expect(usePresentStore.getState().loadError).toBeNull();
  });
});
