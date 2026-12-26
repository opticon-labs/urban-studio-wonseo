/**
 * 발표용 카메라 투어: 뷰를 북마크로 저장하고 순서대로 부드럽게 이동, 스크린샷 저장.
 * 북마크는 scene.bookmarks 에 저장돼 배포 페이지에서도 재생된다(편집은 개발 서버에서만).
 */
import { useState } from 'react';
import { definePlugin } from '@/plugins/types';
import { isDev, newId, useSceneStore } from '@/core/store';
import { useCamera } from '@/core/hooks/useCamera';
import { useScreenshot, downloadBlob } from '@/core/hooks/useScreenshot';
import { Button } from '@/ui/Button';
import { useTourPlayer } from './useTourPlayer';

function Panel() {
  const bookmarks = useSceneStore((s) => s.scene.bookmarks);
  const { addBookmark, updateBookmark, removeBookmark, moveBookmark } = useSceneStore.getState();
  const camera = useCamera();
  const screenshot = useScreenshot();
  const { index, goTo, step } = useTourPlayer(bookmarks);
  const [editing, setEditing] = useState<string | null>(null);
  const [msg, setMsg] = useState('');

  const capture = async () => {
    try {
      const blob = await screenshot();
      const name = index !== null && bookmarks[index] ? bookmarks[index].name : new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      downloadBlob(blob, `urban-studio-${name}.png`);
      setMsg('스크린샷을 저장했습니다.');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <>
      <div className="flex flex-wrap gap-1">
        {isDev && (
          <Button size="sm" variant="primary" onClick={() => { const v = camera.getView(); addBookmark({ id: newId(), name: `뷰 ${bookmarks.length + 1}`, ...v }); }}>
            현재 뷰 저장
          </Button>
        )}
        <Button size="sm" onClick={() => step(-1)} disabled={bookmarks.length === 0}>◀</Button>
        <Button size="sm" onClick={() => step(1)} disabled={bookmarks.length === 0}>▶ 다음</Button>
        <Button size="sm" onClick={() => void capture()}>스크린샷</Button>
      </div>
      {bookmarks.length === 0 && <p className="text-xs text-slate-500">{isDev ? '카메라를 원하는 곳에 두고 "현재 뷰 저장"을 누르세요. 발표 때 ←/→ 키로 넘깁니다.' : '저장된 뷰가 없습니다.'}</p>}
      <ol className="flex flex-col gap-1">
        {bookmarks.map((b, i) => (
          <li key={b.id} className={`flex items-center gap-1 rounded px-1 text-xs ${i === index ? 'bg-blue-50 text-blue-800' : ''}`}>
            <span className="w-4 text-slate-400">{i + 1}</span>
            {editing === b.id ? (
              <input
                autoFocus
                defaultValue={b.name}
                className="flex-1 rounded border border-slate-300 px-1"
                onBlur={(e) => { updateBookmark(b.id, { name: e.target.value || b.name }); setEditing(null); }}
                onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setEditing(null); }}
              />
            ) : (
              <button type="button" className="flex-1 truncate text-left py-0.5" onClick={() => goTo(i)} onDoubleClick={() => isDev && setEditing(b.id)}>{b.name}</button>
            )}
            {isDev && (
              <>
                <button type="button" title="현재 카메라로 갱신" className="text-slate-400 hover:text-slate-700" onClick={() => updateBookmark(b.id, camera.getView())}>⟳</button>
                <button type="button" className="text-slate-400 hover:text-slate-700" onClick={() => moveBookmark(b.id, -1)}>↑</button>
                <button type="button" className="text-slate-400 hover:text-slate-700" onClick={() => moveBookmark(b.id, 1)}>↓</button>
                <button type="button" className="text-red-400 hover:text-red-600" onClick={() => removeBookmark(b.id)}>×</button>
              </>
            )}
          </li>
        ))}
      </ol>
      {msg && <p className="text-xs text-slate-500">{msg}</p>}
    </>
  );
}

export default definePlugin({ id: 'tour', title: '카메라 투어·스크린샷', order: 30, Panel });
