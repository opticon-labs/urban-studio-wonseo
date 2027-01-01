/**
 * npm run check 의 마지막 단계: 저장소를 훑어 슬롭·배포 규칙을 검사한다. 문제가 있으면 exit 1.
 * 규칙은 scripts/lib/check-rules.ts, 설명은 AGENTS.md §6.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { checkExternalUrls, checkPresentation, checkSceneModels, checkSizes, checkStyle, formatProblems, type Problem } from './lib/check-rules.ts';

const root = process.cwd();
const rel = (p: string) => relative(root, p).replace(/\\/g, '/');

function walk(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

function readJson(p: string): unknown {
  try { return JSON.parse(readFileSync(p, 'utf-8')); } catch { return null; }
}

const problems: Problem[] = [];

// 1. src/ 스타일·외부 자원 (+ index.html 의 외부 링크)
for (const p of walk(join(root, 'src'))) {
  if (!/\.(tsx?|css)$/.test(p)) continue;
  const text = readFileSync(p, 'utf-8');
  problems.push(...checkStyle(rel(p), text));
  problems.push(...checkExternalUrls(rel(p), text));
}
if (existsSync(join(root, 'index.html'))) problems.push(...checkExternalUrls('index.html', readFileSync(join(root, 'index.html'), 'utf-8')));

// 2. 파일 크기
const sized = [...walk(join(root, 'public', 'models')), ...walk(join(root, 'public', 'data'))].map((p) => ({ file: rel(p), bytes: statSync(p).size }));
problems.push(...checkSizes(sized));

// 3. scene.json 모델 파일
const scenePath = join(root, 'public', 'scene.json');
const scene = existsSync(scenePath) ? (readJson(scenePath) as { models?: { file: string; name?: string }[]; bookmarks?: { id: string; name: string }[] } | null) : null;
if (existsSync(scenePath) && !scene) problems.push({ file: 'public/scene.json', message: 'JSON 을 해석할 수 없습니다.' });
if (scene) problems.push(...checkSceneModels(scene, (f) => existsSync(join(root, 'public', f))));

// 4. presentation.json
const presPath = join(root, 'public', 'presentation.json');
if (existsSync(presPath)) {
  const doc = readJson(presPath);
  if (!doc) problems.push({ file: 'public/presentation.json', message: 'JSON 을 해석할 수 없습니다.' });
  else problems.push(...checkPresentation(doc, scene?.bookmarks ?? []));
}

if (problems.length) {
  console.error(formatProblems(problems));
  console.error(`\n검사 실패: 문제 ${problems.length}건. 위 줄을 고치고 다시 npm run check.`);
  process.exit(1);
}
console.log(`검사 통과: src ${walk(join(root, 'src')).length}개 파일, 자산 ${sized.length}개, scene ${scene ? scene.models?.length ?? 0 : 0}개 모델${existsSync(presPath) ? ', presentation.json' : ''}.`);
