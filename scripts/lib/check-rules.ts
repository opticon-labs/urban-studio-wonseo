/**
 * `npm run check` 의 정적 검사 규칙(순수 함수). 파일 읽기는 scripts/check-site.ts 가 한다.
 * 목적: AI 가 만든 결과가 슬롭(임의 색·그라디언트·이모지·외부 자원·빈 형용사)으로 흐르지 않게 기계적으로 막는다.
 * 규칙을 바꾸려면 여기와 AGENTS.md §6 를 함께 고친다.
 */
import { hasEmoji, validatePresentation } from '../../src/shared/presentation.ts';
import type { Bookmark } from '../../src/shared/types.ts';

export interface Problem { file: string; line?: number; message: string }

export const MAX_FILE_BYTES = 25 * 1024 * 1024;

const norm = (f: string) => f.replace(/\\/g, '/');
const isUi = (f: string) => norm(f).startsWith('src/ui/');

// 주석을 공백으로 지운다(줄 수 유지): 블록 주석, HTML 주석, 줄 끝 주석(URL 의 :// 는 제외)
export function stripComments(content: string): string {
  const keepLines = (m: string) => m.replace(/[^\n]/g, ' ');
  return content
    .replace(/\/\*[\s\S]*?\*\//g, keepLines)
    .replace(/<!--[\s\S]*?-->/g, keepLines)
    .replace(/^\s*\*.*$/gm, '') // JSDoc 이어지는 줄(' * …')
    .replace(/(^|[^:'"`\w])\/\/.*$/gm, (_, pre: string) => pre);
}

/** 사용을 허용하는 URL(네트워크 요청이 아닌 네임스페이스·로컬) */
const ALLOWED_URL = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]|www\.w3\.org\/)/;

/** 스타일 규칙: 임의 색·그라디언트·애니메이션(src/ui 밖), 이모지, 추가 CSS 파일 */
export function checkStyle(file: string, content: string): Problem[] {
  const f = norm(file);
  const out: Problem[] = [];
  if (f.endsWith('.css')) {
    if (f !== 'src/index.css') out.push({ file: f, message: 'CSS 파일을 새로 만들지 마세요. Tailwind 유틸리티와 src/ui 컴포넌트만 씁니다.' });
    return out;
  }
  stripComments(content).split('\n').forEach((text, i) => {
    const line = i + 1;
    if (!isUi(f)) {
      if (/\b(bg|text|border|from|via|to|ring|shadow)-\[#/.test(text)) out.push({ file: f, line, message: '임의 색(bg-[#…])을 쓰지 마세요. slate/blue 같은 기본 팔레트와 src/ui 만.' });
      if (/\bbg-(gradient|linear|radial|conic)-to-|\bbg-(linear|radial|conic)-/.test(text)) out.push({ file: f, line, message: '그라디언트 배경을 쓰지 마세요.' });
      if (/\banimate-(bounce|pulse|spin|ping)\b/.test(text)) out.push({ file: f, line, message: '장식 애니메이션(animate-*)을 쓰지 마세요.' });
    }
    if (hasEmoji(text)) out.push({ file: f, line, message: 'UI 문자열에 이모지를 쓰지 마세요.' });
  });
  return out;
}

/** 외부 자원 규칙: 주석을 뺀 코드(ts/tsx/css/html)의 http(s) URL. localhost·w3.org 네임스페이스는 허용 */
export function checkExternalUrls(file: string, content: string): Problem[] {
  const f = norm(file);
  const out: Problem[] = [];
  stripComments(content).split('\n').forEach((text, i) => {
    const m = text.match(/https?:\/\/[^\s'"`)<>]+/g);
    if (!m) return;
    const external = m.filter((u) => !ALLOWED_URL.test(u));
    if (external.length) out.push({ file: f, line: i + 1, message: `외부 자원을 불러오지 마세요(오프라인 발표·정적 배포): ${external[0]}` });
  });
  return out;
}

/** 파일 크기 규칙: Cloudflare Pages 단일 파일 25 MiB */
export function checkSizes(entries: { file: string; bytes: number }[]): Problem[] {
  return entries
    .filter((e) => e.bytes > MAX_FILE_BYTES)
    .map((e) => ({ file: norm(e.file), message: `${(e.bytes / 1024 / 1024).toFixed(1)} MB — 25 MiB 를 넘어 배포할 수 없습니다. 텍스처 축소·메쉬 단순화(docs/rhino-export.md) 또는 --radius/--res 조정.` }));
}

/** scene.json 의 모델 파일이 public/ 에 있는지 */
export function checkSceneModels(scene: { models?: { file: string; name?: string }[] }, exists: (publicPath: string) => boolean): Problem[] {
  return (scene.models ?? [])
    .filter((m) => !exists(m.file))
    .map((m) => ({ file: 'public/scene.json', message: `모델 "${m.name ?? m.file}" 의 파일 ${m.file} 이 public/ 에 없습니다. 모델을 지우거나 GLB 를 되돌리세요.` }));
}

/** presentation.json 검증을 Problem 목록으로 */
export function checkPresentation(doc: unknown, bookmarks: Pick<Bookmark, 'id' | 'name'>[]): Problem[] {
  return validatePresentation(doc, bookmarks).map((message) => ({ file: 'public/presentation.json', message }));
}

export function formatProblems(list: Problem[]): string {
  return list.map((p) => `${p.file}${p.line ? `:${p.line}` : ''}  ${p.message}`).join('\n');
}
