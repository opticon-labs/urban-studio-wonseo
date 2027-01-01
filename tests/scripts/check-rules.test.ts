import { describe, expect, test } from 'vitest';
import { checkExternalUrls, checkPresentation, checkSceneModels, checkSizes, checkStyle, formatProblems, MAX_FILE_BYTES } from '../../scripts/lib/check-rules';

describe('checkStyle', () => {
  test('플러그인의 임의 색·그라디언트·애니메이션은 문제, src/ui 는 예외', () => {
    const bad = `<div className="bg-[#123456] text-white bg-gradient-to-r animate-pulse" />`;
    const problems = checkStyle('src/plugins/x/index.tsx', bad);
    expect(problems.map((p) => p.message)).toEqual([
      expect.stringContaining('임의 색'),
      expect.stringContaining('그라디언트'),
      expect.stringContaining('애니메이션'),
    ]);
    expect(problems[0].line).toBe(1);
    expect(checkStyle('src/ui/Button.tsx', bad)).toEqual([]);
  });
  test('일반 Tailwind 색 클래스(bg-blue-600)는 통과', () => {
    expect(checkStyle('src/plugins/x/index.tsx', `<div className="bg-blue-600 text-slate-700" />`)).toEqual([]);
  });
  test('이모지는 문제, 기호는 통과, 주석 줄의 bg-[# 는 통과', () => {
    expect(checkStyle('src/plugins/x/index.tsx', `const a = '완료 ✅';\n`)[0].message).toContain('이모지');
    expect(checkStyle('src/plugins/x/index.tsx', `const a = '▶ 다음 ⟳ × ✓';`)).toEqual([]);
    expect(checkStyle('src/plugins/x/index.tsx', `// 임의 색(bg-[#…]) 금지`)).toEqual([]);
  });
  test('src/index.css 외의 CSS 파일은 문제', () => {
    expect(checkStyle('src/plugins/x/style.css', 'a{}')[0].message).toContain('CSS 파일');
    expect(checkStyle('src/index.css', 'a{}')).toEqual([]);
  });
});

describe('checkExternalUrls', () => {
  test('코드 줄의 외부 URL 은 문제, 주석·localhost 는 통과', () => {
    const src = [
      '// 참고: https://threejs.org/docs',
      ' * https://example.com 도 주석',
      "const a = fetch('https://api.example.com/x');",
      "const b = 'http://localhost:5173';",
      "const c = 'http://127.0.0.1:5173';",
    ].join('\n');
    const p = checkExternalUrls('src/plugins/x/index.tsx', src);
    expect(p).toHaveLength(1);
    expect(p[0].line).toBe(3);
    expect(p[0].message).toContain('외부');
  });
  test('꼬리 주석·JSX 주석·블록 주석·SVG xmlns 는 통과', () => {
    const src = [
      'const a = 1; // https://example.com',
      '{/* https://example.com */}',
      '/* 여러 줄',
      '   https://example.com',
      '*/',
      '<svg xmlns="http://www.w3.org/2000/svg" />',
    ].join('\n');
    expect(checkExternalUrls('src/plugins/x/index.tsx', src)).toEqual([]);
  });
  test('CSS 의 @import url(...) 과 index.html 의 <link> 도 잡는다', () => {
    expect(checkExternalUrls('src/index.css', "@import url('https://cdn.jsdelivr.net/pretendard.css');")[0].message).toContain('외부');
    expect(checkExternalUrls('src/index.css', "/* https://example.com */\n@import 'tailwindcss';")).toEqual([]);
    expect(checkExternalUrls('index.html', '<link href="https://fonts.googleapis.com/css2" rel="stylesheet">')[0].line).toBe(1);
    expect(checkExternalUrls('index.html', '<!-- https://example.com -->')).toEqual([]);
  });
});

describe('checkSizes', () => {
  test('25 MiB 초과 파일만 문제', () => {
    const p = checkSizes([
      { file: 'public/models/a.glb', bytes: MAX_FILE_BYTES + 1 },
      { file: 'public/data/buildings.json', bytes: 1000 },
    ]);
    expect(p).toHaveLength(1);
    expect(p[0].file).toBe('public/models/a.glb');
    expect(p[0].message).toContain('25 MiB');
  });
});

describe('checkSceneModels', () => {
  test('scene.json 이 가리키는 GLB 가 public/ 에 없으면 문제', () => {
    const scene = { models: [{ id: 'a', name: 'A', file: 'models/a.glb' }, { id: 'b', name: 'B', file: 'models/b.glb' }] };
    const p = checkSceneModels(scene, (f) => f === 'models/a.glb');
    expect(p).toHaveLength(1);
    expect(p[0].message).toContain('models/b.glb');
  });
});

describe('checkPresentation', () => {
  test('검증 오류를 Problem 으로 바꾼다', () => {
    const p = checkPresentation({ version: 1, title: '', steps: [] }, []);
    expect(p[0].file).toBe('public/presentation.json');
    expect(p[0].message).toContain('1개 이상');
  });
});

describe('formatProblems', () => {
  test('경로:줄  메시지 한 줄씩', () => {
    expect(formatProblems([{ file: 'a.tsx', line: 3, message: 'x' }, { file: 'b.json', message: 'y' }])).toBe('a.tsx:3  x\nb.json  y');
  });
});
