import { afterEach, describe, expect, test } from 'vitest';
import { existsSync, mkdtempSync, readFileSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { handleSceneSave, handleModelUpload, safeFileName } from '../../scripts/vite-dev-plugin';

const tmps: string[] = [];
const mk = () => { const d = mkdtempSync(join(tmpdir(), 'ussdev-')); tmps.push(d); return d; };
afterEach(() => { for (const d of tmps.splice(0)) rmSync(d, { recursive: true, force: true }); });

describe('handleSceneSave', () => {
  test('잘못된 JSON 은 400', () => {
    expect(handleSceneSave('{nope', mk()).status).toBe(400);
  });
  test('version 이 1이 아니면 400', () => {
    expect(handleSceneSave(JSON.stringify({ version: 2 }), mk()).status).toBe(400);
  });
  test('정상 씬은 public/scene.json 에 2칸 들여쓰기로 저장', () => {
    const pub = mk();
    const scene = { version: 1, models: [], demolished: [], bookmarks: [], disabledPlugins: [], plugins: {} };
    const r = handleSceneSave(JSON.stringify(scene), pub);
    expect(r.status).toBe(200);
    const text = readFileSync(join(pub, 'scene.json'), 'utf-8');
    expect(JSON.parse(text)).toEqual(scene);
    expect(text).toContain('\n  "models"');
  });
});

describe('safeFileName', () => {
  test('한글·공백·괄호는 유지, 금지문자는 _', () => {
    const pub = mk();
    mkdirSync(join(pub, 'models'));
    expect(safeFileName('내 모델 (v2).glb', pub)).toBe('내 모델 (v2).glb');
    expect(safeFileName('a:b.glb', pub)).toBe('a_b.glb');
  });
  test('같은 이름이 있으면 -2, -3 접미', () => {
    const pub = mk();
    mkdirSync(join(pub, 'models'));
    handleModelUpload('x.glb', Buffer.from('glTF'), pub);
    expect(safeFileName('x.glb', pub)).toBe('x-2.glb');
    handleModelUpload('x.glb', Buffer.from('glTF'), pub);
    expect(safeFileName('x.glb', pub)).toBe('x-3.glb');
  });
});

describe('handleModelUpload', () => {
  test('.glb/.gltf 만 받는다', () => {
    expect(handleModelUpload('a.obj', Buffer.alloc(10), mk()).status).toBe(400);
  });
  test('25 MiB 초과는 413 과 안내', () => {
    const r = handleModelUpload('big.glb', Buffer.alloc(26 * 1024 * 1024), mk());
    expect(r.status).toBe(413);
    expect(r.message).toMatch(/25 ?MB/);
    expect(r.message).toContain('docs/rhino-export.md');
  });
  test('정상 업로드는 public/models/ 에 저장하고 경로를 돌려준다', () => {
    const pub = mk();
    const r = handleModelUpload('pavilion.glb', Buffer.from('glTF....'), pub);
    expect(r.status).toBe(200);
    expect(r.file).toBe('models/pavilion.glb');
    expect(existsSync(join(pub, 'models', 'pavilion.glb'))).toBe(true);
  });
});
