/**
 * 개발 서버 전용 API. 브라우저 편집 결과를 저장소 파일로 쓴다.
 *   POST /__dev/scene   (JSON 본문)                → public/scene.json
 *   POST /__dev/models  (바이너리, x-file-name 헤더) → public/models/<파일>
 *   POST /__dev/presentation (JSON 본문, 검증 통과 시)  → public/presentation.json
 * 배포 빌드에는 포함되지 않는다.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { validatePresentation } from '../src/shared/presentation.ts';
import type { Bookmark } from '../src/shared/types.ts';

export const MAX_MODEL_BYTES = 25 * 1024 * 1024;

export interface DevResult { status: number; message: string; file?: string }

export function handleSceneSave(body: string, publicDir: string): DevResult {
  let scene: unknown;
  try { scene = JSON.parse(body); } catch { return { status: 400, message: 'scene JSON 을 해석할 수 없습니다.' }; }
  if (!scene || typeof scene !== 'object' || (scene as { version?: unknown }).version !== 1) {
    return { status: 400, message: 'scene.version 이 1 이어야 합니다.' };
  }
  mkdirSync(publicDir, { recursive: true });
  writeFileSync(join(publicDir, 'scene.json'), JSON.stringify(scene, null, 2) + '\n');
  return { status: 200, message: 'scene.json 저장됨' };
}

/** public/scene.json 의 북마크(없거나 깨졌으면 빈 배열). presentation 의 bookmark 참조 검사용. */
function readBookmarks(publicDir: string): Bookmark[] {
  try {
    const scene = JSON.parse(readFileSync(join(publicDir, 'scene.json'), 'utf-8')) as { bookmarks?: Bookmark[] };
    return Array.isArray(scene.bookmarks) ? scene.bookmarks : [];
  } catch {
    return [];
  }
}

/** 발표 문서 저장. 규칙(src/shared/presentation.ts)에 어긋나면 400 과 오류 목록을 돌려주고 쓰지 않는다. */
export function handlePresentationSave(body: string, publicDir: string): DevResult {
  let doc: unknown;
  try { doc = JSON.parse(body); } catch { return { status: 400, message: 'presentation JSON 을 해석할 수 없습니다.' }; }
  const errors = validatePresentation(doc, readBookmarks(publicDir));
  if (errors.length > 0) return { status: 400, message: errors.join('\n') };
  mkdirSync(publicDir, { recursive: true });
  writeFileSync(join(publicDir, 'presentation.json'), JSON.stringify(doc, null, 2) + '\n');
  return { status: 200, message: 'presentation.json 저장됨' };
}

/** 금지 문자만 바꾸고(한글·공백·괄호 유지) 중복이면 -2, -3 … 접미. */
export function safeFileName(name: string, publicDir: string): string {
  // Windows 의 basename 은 'a:b' 를 드라이브로 해석하므로 경로 구분자만 직접 떼어낸다
  const last = name.split(/[/\\]/).pop() ?? name;
  const cleaned = last.replace(/[/\\:*?"<>|]/g, '_').trim() || 'model.glb';
  const ext = extname(cleaned);
  const stem = cleaned.slice(0, cleaned.length - ext.length);
  let candidate = cleaned;
  for (let n = 2; existsSync(join(publicDir, 'models', candidate)); n++) candidate = `${stem}-${n}${ext}`;
  return candidate;
}

export function handleModelUpload(fileName: string, bytes: Buffer, publicDir: string): DevResult {
  if (!/\.(glb|gltf)$/i.test(fileName)) return { status: 400, message: 'GLB 또는 glTF 파일만 올릴 수 있습니다.' };
  if (bytes.byteLength > MAX_MODEL_BYTES) {
    return {
      status: 413,
      message: `파일이 ${(bytes.byteLength / 1024 / 1024).toFixed(1)}MB 입니다. Cloudflare Pages 제한(25MB)을 넘습니다. 줄이는 방법은 docs/rhino-export.md 를 보세요.`,
    };
  }
  const dir = join(publicDir, 'models');
  mkdirSync(dir, { recursive: true });
  const safe = safeFileName(fileName, publicDir);
  writeFileSync(join(dir, safe), bytes);
  return { status: 200, message: '업로드됨', file: `models/${safe}` };
}

function readBody(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function send(res: ServerResponse, r: DevResult) {
  res.statusCode = r.status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(r));
}

export function devApiPlugin(): Plugin {
  return {
    name: 'urban-studio-dev-api',
    apply: 'serve',
    configureServer(server) {
      const publicDir = server.config.publicDir;
      server.middlewares.use(async (req, res, next) => {
        if (req.method !== 'POST' || !req.url?.startsWith('/__dev/')) return next();
        try {
          const body = await readBody(req);
          if (req.url === '/__dev/scene') return send(res, handleSceneSave(body.toString('utf-8'), publicDir));
          if (req.url === '/__dev/presentation') return send(res, handlePresentationSave(body.toString('utf-8'), publicDir));
          if (req.url === '/__dev/models') {
            const name = decodeURIComponent(String(req.headers['x-file-name'] ?? 'model.glb'));
            return send(res, handleModelUpload(name, body, publicDir));
          }
          send(res, { status: 404, message: '알 수 없는 개발 API' });
        } catch (e) {
          send(res, { status: 500, message: e instanceof Error ? e.message : String(e) });
        }
      });
    },
  };
}
