/** 개발 서버의 /__dev API 클라이언트. 배포 빌드에서는 호출하면 예외. */
import type { SceneFile } from '@/shared/types';
import type { PresentationFile } from '@/shared/presentation';
import { isDev } from '@/core/store';

async function post(url: string, body: BodyInit, headers: Record<string, string> = {}) {
  if (!isDev) throw new Error('저장은 개발 서버(npm run dev)에서만 가능합니다.');
  const res = await fetch(url, { method: 'POST', body, headers });
  const data = (await res.json()) as { status: number; message: string; file?: string };
  if (!res.ok) throw new Error(data.message);
  return data;
}

export const devApi = {
  async saveScene(scene: SceneFile): Promise<void> {
    await post('/__dev/scene', JSON.stringify(scene), { 'Content-Type': 'application/json' });
  },
  async savePresentation(doc: PresentationFile): Promise<void> {
    await post('/__dev/presentation', JSON.stringify(doc), { 'Content-Type': 'application/json' });
  },
  async uploadModel(file: File): Promise<{ file: string }> {
    const r = await post('/__dev/models', await file.arrayBuffer(), {
      'Content-Type': 'application/octet-stream',
      'x-file-name': encodeURIComponent(file.name),
    });
    return { file: r.file! };
  },
};
