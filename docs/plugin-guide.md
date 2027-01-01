# 플러그인 만들기

플러그인은 **폴더 하나**입니다. `src/plugins/<id>/index.tsx` 를 만들면 사이드바와 3D 씬에 자동으로 붙습니다.
코드는 ChatGPT/Codex 에게 시키면 됩니다. 이 문서는 "무엇을 시킬지" 와 "어떻게 확인할지" 를 알려줍니다.

## 1. 2분 만에 첫 플러그인

```bash
# Windows PowerShell
Copy-Item -Recurse src/plugins/_example src/plugins/hello
# Mac
cp -r src/plugins/_example src/plugins/hello
```

`src/plugins/hello/index.tsx` 를 열어 맨 아래 `id: 'example'` → `id: 'hello'`, `title` 을 바꿔 저장하면
`npm run dev` 화면 사이드바에 새 섹션이 나타납니다(기본 꺼짐 `defaultEnabled: false` 라면 **플러그인** 섹션에서 켜세요).

## 2. 구조

```tsx
import { definePlugin } from '@/plugins/types';
import { usePluginState } from '@/core/hooks/usePluginState';

function Panel() { /* 사이드바 UI (HTML/Tailwind) */ }
function Scene() { /* 3D 안에 그릴 것 (react-three-fiber) — 선택 */ }

export default definePlugin({
  id: 'hello',            // 폴더명과 같게, 영문 소문자
  title: '안녕 플러그인',  // 사이드바 제목
  order: 50,              // 작을수록 위 (shadow 10, compare 20, tour 30)
  defaultEnabled: true,   // false 면 사용자가 켜야 보임
  Panel, Scene,
});
```

- `Panel` 과 `Scene` 중 하나만 있어도 됩니다. 캔버스 위에 HTML 을 겹치려면(범례·HUD) `Overlay` 를 추가합니다(`present` 플러그인 참고).
- **상태 저장**: `const [state, set] = usePluginState('hello', { radius: 300 })` → `set({ radius: 500 })`. 저장 버튼을 누르면 `scene.json` 에 남고 배포 페이지에서도 그 값으로 뜹니다.
- **UI 부품**: `@/ui` 의 `Button`, `Slider`, `Toggle`, `Select` 를 쓰면 기존 패널과 같은 모양이 됩니다.

## 3. 쓸 수 있는 데이터(훅)

| 원하는 것 | 훅 |
|---|---|
| 대상지 위도·경도, 범위 | `useSite()` → `site.origin.lat/lon`, `site.bbox` |
| 어떤 지점의 땅 높이 | `useTerrainHeight()` → `heightAt(x, z)` |
| 태양 방향 바꾸기 | `useSunLight()` → `setDirection([x, y, z])` |
| 카메라 읽기/이동 | `useCamera()` → `getView()`, `setView(view, 1500)` |
| 기존 건물 목록(footprint·높이) | `useBuildings()` → `features`, `demolished` |
| 배치한 내 모델 | `useSceneStore(s => s.scene.models)` → `position`(three 좌표) |
| 스크린샷 | `useScreenshot()` → `await shot()` → `downloadBlob(blob, 'a.png')` |

좌표: 3D(three) 좌표는 `[x=동, y=위, z=-북]`, 데이터(GeoJSON) 좌표는 `[x=동, y=북]` 미터. 변환은 `@/core/geo/coords` 의 `localToThree`, `threeToLocal`.

## 4. 예시 플러그인 3개(코드 참고용)

- `shadow/` — 날짜·시각 슬라이더 → `suncalc` 로 태양 고도·방위 → `setDirection`. **조명을 조작하는 예**.
- `compare/` — "전/후" 토글 + 단축키 `B`. 전: 내 모델 숨김·철거 건물 복원. **전역 상태를 바꾸는 예**.
- `tour/` — 카메라 북마크 추가·이름·순서·재생(←/→)·스크린샷. **카메라와 저장 상태를 함께 쓰는 예**.
- `present/` — 발표 모드. **Overlay 슬롯·키보드·개발 서버 저장(별도 JSON)을 쓰는 예**.

## 5. ChatGPT/Codex 에게 시키는 법

저장소 폴더를 연 상태에서(Codex 라면 작업 디렉터리로 지정) 이렇게 요청하세요:

> "AGENTS.md 와 docs/plugin-guide.md 를 읽어. `src/plugins/_example` 을 참고해서 `src/plugins/catchment` 플러그인을 만들어줘.
> 기능: 배치된 첫 번째 모델 위치에서 반경 R(슬라이더 50~1000 m, 기본 300) 안에 있는 기존 건물 수와 총 연면적(footprint 면적 × 층수)을 패널에 표시하고, 3D 에는 그 반경 원을 그려줘.
> 계산은 `catchment.ts` 로 분리하고 `tests/plugins/catchment.test.ts` 를 써. 끝나면 `npm run check` 결과를 보여줘."

요청문의 빈칸 틀(설계 의도 → 화면에 보일 것 → 검사 → 하지 말 것)은 [prompts.md](prompts.md) 에 있습니다.

아이디어:
- 일조: 특정 지점이 하루 중 몇 시간 그림자에 드는지(여러 시각 샘플링, 레이캐스트)
- 조망: 선택한 북마크에서 모델이 가리는 건물 표시
- 보행 거리: 모델에서 도로중심선 따라 300/500 m 등시선(간단히 직선 반경으로 시작)
- 재질 스위치: 모델의 특정 재질을 패널에서 색 바꾸기
- 1인칭 걷기 모드

## 6. 확인

```bash
npm run check       # typecheck + test + 슬롭 규칙. 빨간 줄 없어야 함
npm run dev         # 사이드바에 섹션이 나타나고, 저장 → 새로고침 후 값이 유지되는지
npm run build && npm run preview   # 배포 모드(읽기 전용)에서도 동작하는지
```

## 7. 규칙

- `src/core` 를 고치지 않고 해결할 수 있으면 그렇게. 정말 필요하면 AI 에게 "왜 core 를 고쳐야 하는지" 설명하게 하세요.
- 외부 CDN·API 호출 금지(오프라인 발표, 정적 배포).
- `Scene` 안에는 DOM(`<div>`) 을 넣을 수 없습니다. 글자를 3D 에 띄우려면 `@react-three/drei` 의 `Html` 또는 `Text` 를 쓰세요.
- 플러그인을 지우려면 폴더를 지우면 끝입니다(`scene.json` 의 옛 상태는 무시됨).
