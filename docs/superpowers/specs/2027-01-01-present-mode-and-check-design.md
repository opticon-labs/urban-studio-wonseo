# 발표 모드 + 슬롭 검사 설계 (2027-01-01)

## 의도

학생 산출물은 "수치지도 위 3D 도시 + 내 Rhino 모델"인 **웹 페이지 하나**다. 발표자료를 따로 만들지 않고 그 페이지가 곧 발표가 되게 한다(사용자 결정: A안, 페이지 안 발표 모드).
동시에 AI 에이전트(Codex/Claude)가 만든 결과가 "AI 슬롭"(빈 형용사, 이모지, 그라디언트, 화면과 무관한 장)으로 흐르지 않도록 규칙을 **명령으로 강제**한다(글은 부탁, 설정은 강제).

## 목표 / 비목표

- 목표: ① `?present` 로 여는 발표 모드 ② `public/presentation.json` 데이터 계약과 편집 패널(개발 서버) ③ `npm run check` 한 번으로 typecheck·test·슬롭 검사 ④ Claude 도 같은 지시문을 읽게(`CLAUDE.md`) ⑤ 학생이 복붙할 요청문 3종과 발표 만들기 안내
- 비목표: 발표자 노트(화면 하나뿐), 슬라이드 전환 효과, 오디오, PDF 내보내기, 플러그인별 임의 상태 저장(전/후·태양만)
- 반목표(이러면 실패): 에이전트가 카메라를 "지어내는" 것. 뷰는 사람이 잡고(북마크·장 추가 버튼) 에이전트는 글과 순서만 다듬는다.

## 제약

- 기존 계약 유지: `scene.json` 형식, 플러그인 자동 등록, `src/core` 최소 수정, 외부 자원 금지, Tailwind 유틸리티만, 한국어.
- 테스트는 node 환경 vitest. React 컴포넌트는 로직을 함수로 빼서 테스트.
- 배포본은 읽기 전용: 편집·저장은 `/__dev/*` 로만.

## 접근 (검토한 대안)

- **A. 페이지 안 발표 모드(채택)**: 같은 URL, `?present`. 산출물 = 발표. 스타터 작업 1일.
- B. HTML 덱 + 3D iframe: 산출물 둘, 상태 동기화 코드 별도, 학생이 덱 HTML까지 손댐.
- C. 북마크 + 스크린샷 + PPT: 가장 싸지만 "발표가 결합된 페이지"가 아님.

## 설계

### 1. 데이터 계약 `public/presentation.json` (`src/shared/presentation.ts` 가 원본)

```json
{ "version": 1, "title": "원서동 주택 수리",
  "steps": [
    { "id": "s1", "title": "대상지", "body": "창덕궁 담장과 맞닿은 경사지. 남측 4 m 도로.",
      "view": { "position": [x,y,z], "target": [x,y,z] },   // 또는 "bookmark": "<북마크 id 또는 이름>"
      "compare": "before",                                  // "before" | "after" | 생략(그대로)
      "sun": { "date": "2027-06-21", "hour": 14 } }         // 생략 가능
  ] }
```

규칙(`validatePresentation`이 검사, 개발 서버 저장·`npm run check`·앱 로드에서 같은 함수 사용):
- `steps` 1~12개. `title` 1~20자, `body` 0~120자. `view` 또는 `bookmark` 중 하나 필수(`bookmark` 는 scene.json 에 있어야 함).
- 금지어(`BANNED_WORDS`): 혁신적, 획기적, 스마트, 시너지, 최적의, 차별화, 미래지향, 다양한, 효율적인, 아름다운. 이모지(U+1F000–1FAFF, U+2600–27BF) 금지.
- 오류 메시지는 한국어, "n번째 장: …" 형식.

### 2. 플러그인 `src/plugins/present`

- `present.ts`(순수 로직): `parsePresentFlag(search)`, `withPresentFlag(url, on)`, `keyToAction(key, shift)` → `'next'|'prev'|'first'|'last'|'exit'|{goto:n}|null`, `clampIndex`, `resolveView(step, bookmarks)`.
- `usePresentation.ts`: `/presentation.json` fetch(없으면 빈 문서), 현재 장 index, `goTo(i)`: 카메라 1500 ms 이동 + compare 적용 + sun 적용(`setPluginState('shadow', …)`, 원래 dirty 가 false 였으면 `markSaved()` 로 되돌림).
- `Panel`(사이드바): 장 목록(번호·제목), 클릭 → goTo. 개발 서버에서만: "현재 뷰로 장 추가", 제목·본문 인라인 편집, 전/후·태양 "지금 상태로" 토글, ↑↓×, "저장"(`POST /__dev/presentation`), 검사 오류 표시. "발표 시작" 버튼(항상): URL 에 `?present` 붙이고 `presenting=true`.
- `Overlay`(새 슬롯): `presenting` 일 때만. 왼쪽 아래 카드(제목·본문·`n / N`), 오른쪽 아래 작은 안내("← → 이동 · Esc 종료"). 키: →/Space/PageDown 다음, ←/PageUp 이전, Home/End, 1~9 점프, Esc 종료(`?present` 제거). 입력창 포커스 중엔 무시. 첫 진입 시 1번 장으로 이동(애니메이션 0).
- 전/후 단축키 B, 투어 ←/→ 와 충돌: 발표 모드 중에는 투어의 키 핸들러가 꺼져야 함 → `useTourPlayer` 는 `presenting` 이면 키를 무시(core 아님, 플러그인 수정).

### 3. core 최소 수정

- `PluginDef.Overlay?: ComponentType` 추가, `src/plugins/PluginOverlays.tsx` 가 `<main>` 안에 absolute 로 렌더(`pointer-events-none`, 자식 카드만 `pointer-events-auto`).
- store: `presenting: boolean`, `setPresenting(on)`. 초기값 `parsePresentFlag(location.search)`.
- `AppShell`: `chrome={!presenting}` — false 면 헤더·사이드바 숨김.
- `scripts/vite-dev-plugin.ts`: `POST /__dev/presentation` → `validatePresentation` 통과 시 `public/presentation.json` 저장, 실패면 400 + 오류 목록. `devApi.savePresentation(doc)`.

### 4. `npm run check` = `npm run typecheck && npm test && tsx scripts/check-site.ts`

`scripts/lib/check-rules.ts`(순수 함수, 테스트 대상) + `scripts/check-site.ts`(파일 읽고 출력). 검사:
1. `public/presentation.json` 있으면 `validatePresentation`(+ bookmark 존재).
2. 스타일: `src/**/*.css` 는 `src/index.css` 만. `src/**` 에서 `src/ui/` 밖의 Tailwind 임의 색 `(bg|text|border|from|via|to)-\[#`, 그라디언트 `bg-gradient-to-|bg-linear-to-`, `animate-(bounce|pulse|spin|ping)` 금지. `src/**/*.tsx` 이모지 금지.
3. 외부 자원: `src/**` 주석 아닌 줄의 `https?://`(localhost·127.0.0.1 제외) 금지.
4. 크기: `public/models/*.glb`, `public/data/*` 각 25 MiB 이하.
5. `scene.json` 의 모든 `models[].file` 이 `public/` 에 존재.
출력: 문제마다 `경로:줄  설명` 한 줄, 끝에 요약. 문제 있으면 exit 1.

### 5. 문서·지시문

- `CLAUDE.md`: `@AGENTS.md` 한 줄 + "Codex 와 같은 규칙" 안내.
- `AGENTS.md`: 구조·명령(`check`)·계약(presentation.json)·Overlay 슬롯·슬롭 규칙(§6)·절차 E(발표 시퀀스)·하지 말 것 갱신.
- `docs/presentation-guide.md`: 발표 만들기 4단계(북마크 → 장 → 글 → 검사), 장 규칙, 발표 순서 틀(대상지·문제 → 제안 → 전/후·시뮬레이션 → 과정).
- `docs/prompts.md`: 요청문 카드 3종(기능 추가·발표 시퀀스·검토) + 빈칸 규칙.
- README: ⑩ 발표 모드 신설, 배포 ⑪, 막혔을 때 ⑫, 검사 명령에 `npm run check`.
- 5강 덱·수업계획서의 "①~⑪" → "①~⑫".

## 빌더에게 맡기는 것

카드의 정확한 여백·글꼴 크기(`src/ui` 톤 유지), 빈 presentation 일 때 안내 문구, 편집 패널의 세부 배치.
