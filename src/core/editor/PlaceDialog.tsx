import { useState } from 'react';
import { Button } from '@/ui/Button';
import type { PlacementMode } from './placement';

export function PlaceDialog({ fileName, warning, onConfirm, onCancel }: {
  fileName: string;
  warning?: (mode: PlacementMode) => string | undefined;
  onConfirm: (mode: PlacementMode) => void;
  onCancel: () => void;
}) {
  const [mode, setMode] = useState<PlacementMode>('asIs');
  const warn = warning?.(mode);
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/30">
      <div className="w-[420px] rounded-lg bg-white p-5 shadow-xl text-sm text-slate-800">
        <h2 className="font-semibold mb-1">모델 배치: {fileName}</h2>
        <p className="text-xs text-slate-500 mb-3">어디에 놓을까요?</p>
        <label className="flex gap-2 items-start mb-2 cursor-pointer">
          <input type="radio" checked={mode === 'asIs'} onChange={() => setMode('asIs')} className="mt-1 accent-blue-600" />
          <span><b>Rhino 맥락 좌표 그대로</b> (기본)<br /><span className="text-xs text-slate-500">context.obj 를 불러온 Rhino 파일에서 모델링했다면 이걸 고르세요. 제자리에 놓입니다.</span></span>
        </label>
        <label className="flex gap-2 items-start mb-3 cursor-pointer">
          <input type="radio" checked={mode === 'camera'} onChange={() => setMode('camera')} className="mt-1 accent-blue-600" />
          <span><b>카메라 앞 지면에 놓기</b><br /><span className="text-xs text-slate-500">모델 바닥 중심을 원점으로 모델링했다면 이걸 고르고, 나중에 기즈모로 옮기세요.</span></span>
        </label>
        {warn && <p className="mb-3 rounded bg-amber-50 border border-amber-300 p-2 text-xs text-amber-800">⚠ {warn}</p>}
        <div className="flex justify-end gap-2">
          <Button onClick={onCancel}>취소</Button>
          <Button variant="primary" onClick={() => onConfirm(mode)}>배치</Button>
        </div>
      </div>
    </div>
  );
}
