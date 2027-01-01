# 발표 모드 + 슬롭 검사 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 같은 URL 의 `?present` 로 열리는 발표 모드와, 슬롭 규칙을 강제하는 `npm run check` 를 스타터에 넣는다.

**Architecture:** 데이터 계약과 검증은 `src/shared/presentation.ts` 한 곳. 발표 모드는 플러그인 `src/plugins/present`(Panel + 새 Overlay 슬롯). core 는 Overlay 슬롯·`presenting` 상태·AppShell chrome·dev API 한 엔드포인트만 손댄다. 정적 검사는 `scripts/lib/check-rules.ts` 순수 함수 + `scripts/check-site.ts` 러너.

**Tech Stack:** React 19, zustand, react-three-fiber, vitest(node), tsx.

**Spec:** docs/superpowers/specs/2027-01-01-present-mode-and-check-design.md

## Global Constraints
- 한국어 UI·주석·오류. Tailwind 유틸리티만, 새 CSS 파일 금지. 외부 자원 금지. 새 의존성 없음.
- 장 1~12, 제목 ≤20자, 본문 ≤120자, 금지어 10개, 이모지 범위 U+1F000–1FAFF·U+2600–27BF. 파일 한도 25 MiB.
- `scene.json` 계약 변경 없음.

## Review Focus
1. `presentation.json` 이 없거나 깨졌을 때 앱이 죽지 않고 패널에 안내만 → Task 3 테스트(`loadPresentation` 실패 → 빈 문서 + 오류 문자열).
2. `bookmark` 가 scene 에 없을 때 → Task 1 `resolveView` 가 null, 검증이 오류.
3. 입력창 포커스 중 키 → Task 2 `keyToAction` 은 호출자가 거르므로 Overlay 훅에서 `isTyping` 검사(리뷰 포인트).
4. 발표 중 태양 변경이 dev 에서 dirty 를 만들지 않음 → Task 3 `applyStep` 테스트(store 직접).
5. 검사기가 `src/ui` 의 색 클래스를 오탐하지 않음 → Task 5 테스트.

---

### Task 1: 데이터 계약 + 검증 `src/shared/presentation.ts`
**Files:** Create `src/shared/presentation.ts`, Test `tests/shared/presentation.test.ts`
**Produces:** `interface PresentationStep { id; title; body; view?; bookmark?; compare?: 'before'|'after'; sun?: {date; hour} }`, `interface PresentationFile { version: 1; title: string; steps: PresentationStep[] }`, `emptyPresentation()`, `LIMITS = { steps: 12, title: 20, body: 120 }`, `BANNED_WORDS: string[]`, `hasEmoji(s): boolean`, `validatePresentation(doc: unknown, bookmarks?: {id;name}[]): string[]` (빈 배열이면 통과), `resolveView(step, bookmarks): CameraView | null`.
- [ ] 테스트: 정상 문서 → `[]`; 13장 → "장은 12개 이하"; 제목 21자 → "1번째 장: 제목은 20자 이하"; 본문 121자; view·bookmark 둘 다 없음; bookmark 미존재; 금지어 "혁신적인" → "금지어(혁신적)"; 이모지 "✨"; `hasEmoji('▶')` false; `resolveView` bookmark id·이름 모두 해결.
- [ ] RED 확인 → 구현 → GREEN → commit `feat(shared): presentation.json 계약과 검증`

### Task 2: 순수 로직 `src/plugins/present/present.ts`
**Files:** Create `src/plugins/present/present.ts`, Test `tests/plugins/present.test.ts`
**Produces:** `parsePresentFlag(search: string): boolean`, `withPresentFlag(href: string, on: boolean): string`, `type PresentAction = 'next'|'prev'|'first'|'last'|'exit'|{goto:number}`, `keyToAction(key: string): PresentAction | null`, `clampIndex(i, len)`.
- [ ] 테스트: `?present`·`?a=1&present=1` true, `?presentation` false; `withPresentFlag('http://x/?a=1', true)` 에 `present=1`, off 면 제거; 키 매핑(ArrowRight/ ' '/PageDown→next, ArrowLeft/PageUp→prev, Home/End, Escape→exit, '3'→{goto:2}, 'x'→null); clamp.
- [ ] RED → 구현 → GREEN → commit `feat(present): 발표 모드 순수 로직`

### Task 3: core 슬롯 + 상태 + dev API
**Files:** Modify `src/plugins/types.ts`(Overlay), Create `src/plugins/PluginOverlays.tsx`, Modify `src/core/store.ts`(presenting/setPresenting, 초기값 `parsePresentFlag(globalThis.location?.search ?? '')`), Modify `src/ui/AppShell.tsx`(`chrome?: boolean`), Modify `src/App.tsx`(PluginOverlays, chrome), Modify `scripts/vite-dev-plugin.ts`(`handlePresentationSave(body, publicDir, bookmarks)` + 라우트), Modify `src/core/dev/devApi.ts`(`savePresentation`), Tests `tests/core/store.test.ts`(presenting 토글), `tests/scripts/vite-dev-plugin.test.ts`(저장 성공/검증 실패 400).
- [ ] 테스트 먼저(RED) → 구현 → GREEN → commit `feat(core): 플러그인 Overlay 슬롯, presenting 상태, /__dev/presentation`

### Task 4: 플러그인 `src/plugins/present` (Panel·Overlay·훅)
**Files:** Create `src/plugins/present/usePresentation.ts`, `src/plugins/present/index.tsx`; Modify `src/plugins/tour/useTourPlayer.ts`(presenting 이면 키 무시); Test `tests/plugins/present.test.ts`(추가: `applyStepToStore(step, store)` 가 compare·sun 적용하고 dirty 를 유지/복원).
- [ ] `applyStepToStore(step, st = useSceneStore.getState())` 순수 함수 테스트(RED) → 구현 → GREEN
- [ ] Panel/Overlay 구현 → `npm run typecheck && npm test` → `npm run dev` 로 눈 확인(장 추가·저장·`?present`·키·Esc) → commit `feat(present): 발표 모드 플러그인`

### Task 5: 검사기 `scripts/lib/check-rules.ts` + `scripts/check-site.ts` + `npm run check`
**Files:** Create `scripts/lib/check-rules.ts`, `scripts/check-site.ts`; Modify `package.json`; Test `tests/scripts/check-rules.test.ts`.
**Produces:** `interface Problem { file: string; line?: number; message: string }`, `checkStyle(file, content): Problem[]`, `checkExternalUrls(file, content): Problem[]`, `checkSizes(entries: {file; bytes}[]): Problem[]`, `checkSceneModels(scene, exists: (p)=>boolean): Problem[]`, `checkPresentation(doc, bookmarks): Problem[]`, `formatProblems(list): string`.
- [ ] 테스트: `bg-[#123456]` in `src/plugins/x/index.tsx` 문제 / 같은 것 `src/ui/Button.tsx` 통과; `bg-gradient-to-r`; 이모지; 주석 줄 URL 통과·코드 줄 URL 문제·localhost 통과; 26 MiB 문제; 없는 모델 파일; `formatProblems`.
- [ ] RED → 구현 → `npm run check` 가 현재 저장소에서 통과하는지 확인 → commit `feat: npm run check (typecheck+test+슬롭 검사)`

### Task 6: 문서·지시문
**Files:** Create `CLAUDE.md`, `docs/presentation-guide.md`, `docs/prompts.md`; Modify `AGENTS.md`, `README.md`, `docs/plugin-guide.md`(Overlay 한 줄, check 명령); `public/presentation.json` 샘플(왕십리 2장, 북마크 없이 view 직접).
- [ ] 작성 → `npm run check` 통과 → commit `docs: CLAUDE.md, 발표 안내, 요청문 카드, AGENTS 갱신`

### Task 7: 5강 덱·수업계획서 번호 갱신, CI 에 check
- [ ] `.github/workflows/ci.yml` 에 `npm run check` 대신 마지막 단계로 `npx tsx scripts/check-site.ts`; AI_curriculum 덱·md "①~⑪"→"①~⑫" → commit
