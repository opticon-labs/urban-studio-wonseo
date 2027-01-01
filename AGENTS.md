# AGENTS.md — AI 코딩 도우미(ChatGPT/Codex/Claude)를 위한 안내

이 저장소는 건축 수업용 스타터입니다. 사용자는 **코딩 경험이 거의 없는 학생**입니다.
변경은 작게, 설명은 한국어로, 검증은 반드시 명령으로 하세요.

## 1. 한 줄 요약

수치지도 SHP → (`scripts/import-site.ts`) → `public/data/*.json` + `terrain.bin` → React/three.js 앱이 3D 로 렌더 →
학생이 GLB 를 드롭·배치·저장(`public/scene.json`) → 발표 장을 저장(`public/presentation.json`, `?present` 로 발표) → `vite build` → Cloudflare(Workers & Pages, `wrangler.jsonc`) 정적 배포.

## 2. 구조

```
scripts/
  import-site.ts        SHP 폴더 → public/data (runImport)
  export-rhino.ts       public/data → context.obj/.mtl (Rhino Import 용)
  layer-map.ts          수치지도 파일명 코드 → 레이어 (여기에 한 줄 추가로 레이어 확장)
  vite-dev-plugin.ts    개발 서버 전용 API: POST /__dev/scene, POST /__dev/models (25 MiB 제한), POST /__dev/presentation
  check-site.ts         npm run check 의 정적 검사 러너 (규칙: lib/check-rules.ts)
  lib/                  shp·dbf·prj 파서, 지형 TIN→격자, OBJ 작성기
src/
  shared/               scripts 와 앱이 공유: types.ts(데이터 계약), presentation.ts(발표 계약·검증), terrain.ts, extrude.ts
  core/
    store.ts            zustand 전역 상태 (scene, 선택, 레이어, 태양, 카메라 API)
    loaders/loadSite.ts public/data + scene.json 로딩
    scene/              Terrain, Buildings(머지드 지오메트리·피킹), DrapedPolygons, Lights, CameraRig, PlacedModels
    editor/             GLB 드롭, 배치 대화상자, TransformControls 기즈모, 저장·단축키
    panels/             사이드바 기본 패널(건물 정보, 모델, 철거 목록, 레이어, 플러그인 on/off)
    hooks/              플러그인용 공개 훅 (아래 §5)
    geo/coords.ts       로컬 미터 ↔ three 좌표
  plugins/
    types.ts            definePlugin
    index.ts            import.meta.glob 자동 등록
    _example/ shadow/ compare/ tour/ present/(발표 모드: Panel 편집 + Overlay 카드)
  ui/                   Button, Slider, Toggle, Select, Section, Panel, AppShell (Tailwind v4)
tests/                  vitest (node 환경). 픽스처: tests/fixtures/shp, tests/fixtures/box.glb
public/data/            변환 결과(샘플 포함, 커밋됨)   public/models/  GLB   public/scene.json  씬 상태   public/presentation.json  발표 장
wrangler.jsonc          Cloudflare 배포 설정(dist 서빙). name 은 Cloudflare 프로젝트(Worker) 이름과 같게
```

## 3. 명령

| 명령 | 뜻 |
|---|---|
| `npm run dev` | 개발 서버(저장·업로드 가능) http://localhost:5173 |
| `npm run build` / `npm run preview` | 배포 빌드(읽기 전용) / 빌드 미리보기 |
| `npm test` | vitest 전체 |
| `npm run typecheck` | `tsc --noEmit` |
| **`npm run check`** | typecheck + test + 슬롭·배포 규칙 검사(`scripts/check-site.ts`). **작업을 마칠 때 반드시** |
| `npm run import -- <폴더...> [--extra <폴더>] [--center 위도,경도 또는 E,N] [--radius m] [--res m] [--out 경로]` | 변환 |
| `npm run export-rhino [-- --data public/data --out 경로.obj]` | Rhino 맥락 OBJ |

변경 후 **항상** `npm run check` 를 돌리고(실패한 줄을 그대로 고칠 것), UI 변경이면 `npm run dev` 로 눈으로 확인하세요.
CI(`.github/workflows/ci.yml`)는 Windows·macOS 에서 test → import(픽스처) → typecheck → build → check:site 를 돌립니다.

## 4. 데이터 계약 (`src/shared/types.ts` 가 원본)

### 좌표계
- 변환기는 재투영하지 않습니다. 수치지도 TM 좌표(EPSG:5186 등, m 단위)를 **원점(`--center` 또는 bbox 중심)만 빼서** 로컬 미터로 만듭니다.
- 데이터 파일(GeoJSON)은 `[x=동, y=북]` 로컬 미터. three.js 는 Y-up 이라 **`[x, z, -y]`** 로 올립니다(`src/core/geo/coords.ts` 의 `localToThree`/`threeToLocal`).
- OBJ(`export-rhino`)도 three 와 같은 Y-up 으로 쓰고, Rhino Import 기본값(Y→Z)이 Z-up 으로 바꿉니다. 따라서 **Rhino 좌표 (X, Y, Z) == 웹 좌표 (x, -z, y)** 이며, "Rhino 좌표 그대로" 배치는 위치 `[0,0,0]`·회전 0·스케일 1 입니다.

### `public/data/site.json` (`SiteManifest`)
`origin{E,N,lat,lon}`, `bbox`, `floorHeight: 3.5`, `terrain{cols,rows,res,originX,originY,minZ,maxZ,flat}`, `layers{buildings,roads,water,parcels,contours}` → 파일명, `counts`, `warnings`.

### 레이어 GeoJSON
- `buildings.json`: Polygon/MultiPolygon, `properties: { ufid, floors, height, baseZ, ...원속성(명칭·용도·층수 등) }`. 층수 없으면 1층. `height = floors * 3.5`.
- `roads.json`(면), `water.json`(면), `parcels.json`(면, `--extra` 없으면 빈 컬렉션), `contours.json`(선, `properties.z`).

### `terrain.bin`
`Float32Array(cols*rows)`, row-major, `(c, r)` → `x = originX + c*res`, `y = originY + r*res`. 샘플링은 `src/shared/terrain.ts` 의 `sampleHeight(grid, x, y)`(쌍선형).

### `public/scene.json` (`SceneFile`)
```json
{ "version": 1,
  "models": [{ "id", "name", "file": "models/xxx.glb", "position": [x,y,z], "rotationY", "scale", "visible" }],
  "demolished": ["건물 UFID"], "bookmarks": [{ "id","name","position","target" }],
  "disabledPlugins": ["id"], "plugins": { "<pluginId>": { ...플러그인 상태 } } }
```
저장은 개발 서버에서 `POST /__dev/scene` 로만 일어납니다(`import.meta.env.DEV`). 배포본은 읽기 전용.

### `public/presentation.json` (`PresentationFile`, 원본 `src/shared/presentation.ts`)
```json
{ "version": 1, "title": "원서동 주택 수리",
  "steps": [{ "id": "s1", "title": "대상지", "body": "창덕궁 담장과 맞닿은 경사지. 남측 4 m 도로.",
              "view": { "position": [x,y,z], "target": [x,y,z] },   // 또는 "bookmark": "<scene.json 북마크 id 또는 이름>"
              "compare": "before", "sun": { "date": "2027-06-21", "hour": 14 } }] }   // compare·sun 은 생략 가능
```
- 장 **1~12개**, `title` **1~20자**, `body` **0~120자**, `view` 또는 `bookmark` 필수. 금지어·이모지 금지(§6). `validatePresentation` 이 개발 서버 저장·`npm run check`·앱 로드에서 같은 규칙으로 검사합니다.
- **카메라(view)는 사람이 잡습니다.** 에이전트는 좌표를 지어내지 말고, 기존 `view` 를 유지하거나 `scene.json` 의 북마크를 `bookmark` 로 참조하세요. 글(title·body)과 순서·compare·sun 만 다듬습니다.
- 편집은 앱의 **발표** 패널(개발 서버) 또는 이 파일 직접 편집. 직접 고쳤으면 `npm run check` 로 검증.

## 5. 플러그인 계약

`src/plugins/<id>/index.tsx` 에서 `definePlugin` 을 **default export** 하면 자동 등록됩니다(레지스트리 수정 불필요).

```tsx
import { definePlugin } from '@/plugins/types';
import { usePluginState } from '@/core/hooks/usePluginState';
import { Slider } from '@/ui/Slider';

function Panel() {
  const [s, set] = usePluginState('myplugin', { radius: 300 });   // scene.plugins.myplugin 에 저장됨
  return <Slider label="반경" value={s.radius} min={50} max={1000} onChange={(v) => set({ radius: v })} format={(v) => `${v} m`} />;
}
function Scene() {
  const [s] = usePluginState('myplugin', { radius: 300 });
  return <mesh rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[s.radius - 1, s.radius, 64]} /><meshBasicMaterial color="#e5484d" /></mesh>;
}
export default definePlugin({ id: 'myplugin', title: '내 플러그인', order: 50, defaultEnabled: true, Panel, Scene });
```

- `id`: 영문 소문자(`^[a-z][a-z0-9_-]*$`), 폴더명과 같게. `order` 작을수록 위. `defaultEnabled: false` 면 사용자가 플러그인 패널에서 켜야 보임.
- `Panel` 은 사이드바 `Section` 안에 들어가므로 제목은 쓰지 마세요. `Scene` 은 `<Canvas>` 안이므로 DOM 요소 금지(three 요소만).
- `Overlay`(선택): 캔버스 위에 겹치는 HTML(범례·HUD·발표 카드). 컨테이너는 `pointer-events-none` 이므로 클릭이 필요한 요소에만 `pointer-events-auto`. 발표 모드 여부는 `useSceneStore(s => s.presenting)`.

### 공개 훅 (`src/core/hooks/`)
| 훅 | 반환 |
|---|---|
| `usePluginState(id, defaults)` | `[state, set(patch)]` — scene.json 에 저장·배포 포함 |
| `useSite()` | `SiteManifest \| null` (origin.lat/lon, bbox, terrain 메타) |
| `useTerrainHeight()` | `(x, z) => y` three 좌표에서 지형 높이 |
| `useSunLight()` | `{ direction: [x,y,z], setDirection }` 단위 벡터, y<=0 이면 밤 |
| `useCamera()` | `{ getView(): {position,target}, setView(view, ms?) }` |
| `useBuildings()` | `{ features: BuildingFeature[], demolished: string[] }` 로컬 좌표 footprint + height/baseZ/floors |
| `useScreenshot()` + `downloadBlob(blob, name)` | 현재 캔버스 PNG |
| `useSceneStore(selector)` | 전역 상태 직접 접근(`scene.models`, `selectedId`, `compareBefore`, `setCompareBefore`, `demolish`, `presenting`, …) |

예시는 `src/plugins/shadow`(조명 조작+suncalc), `compare`(전역 토글+단축키), `tour`(카메라·북마크·스크린샷), `present`(Overlay·키보드·개발 서버 저장) 를 보세요.

## 6. 규약

- **한국어**: UI 문구·주석·커밋 메시지·오류 메시지 모두 한국어.
- **스타일**: Tailwind v4 유틸리티만. 새 CSS 파일 만들지 말고 `src/ui` 컴포넌트를 재사용.
- **슬롭 금지(`npm run check` 가 강제)**: `src/ui` 밖에서 임의 색(`bg-[#…]`)·그라디언트·장식 애니메이션(`animate-*`) 금지. UI 문자열에 **이모지 금지**. 색은 기존 팔레트(slate·blue·amber·red)만. "예쁘게" 는 요청이 아니므로 스스로 꾸미지 말 것.
- **발표 글**: 장 하나 = 화면에서 확인되는 사실 하나. 숫자는 단위와 함께(`반경 300 m 안 건물 42동`). 금지어 — 혁신적·획기적·스마트·시너지·최적의·차별화·미래지향·다양한·효율적인·아름다운. 제목 20자·본문 120자.
- **`src/core` 수정은 최소화**: 기능 추가는 플러그인으로. core 를 고쳐야 한다면 이유를 커밋 메시지에 적고 관련 테스트를 추가.
- **외부 네트워크 리소스 금지**: CDN 스크립트·외부 타일·외부 폰트 로드 금지. 모든 자산은 `public/` 에(오프라인 발표·Cloudflare 정적 배포 전제).
- **파일 크기**: `public/models/*.glb` 와 `public/data/*` 각 파일 **25 MiB 이하**(Cloudflare 정적 자산 단일 파일 제한). 초과 시 `--radius`·`--res` 조정 또는 텍스처 축소.
- **좌표**: 위 §4 규칙 외의 좌표 변환(재투영 등)을 새로 넣지 말 것.
- **의존성 추가는 신중히**: 꼭 필요하면 `npm i` 후 `package-lock.json` 을 함께 커밋.
- **테스트**: `tests/` 에 vitest. 순수 로직은 `tests/**`, React 컴포넌트는 가능한 한 로직을 훅/함수로 빼서 테스트(`tests/plugins/tour.test.ts` 참고).
- 타입은 `src/shared/types.ts` 를 import 해서 쓰고, 중복 정의하지 않기. 경로 별칭 `@/` = `src/`.

## 7. 자주 받는 요청의 작업 절차

### A. 새 플러그인 추가
1. `src/plugins/_example` 을 `src/plugins/<id>` 로 복사, `id`·`title`·`order` 수정.
2. 상태는 `usePluginState`, 데이터는 §5 훅으로만 접근.
3. 계산 로직은 `src/plugins/<id>/<name>.ts` 로 분리하고 `tests/plugins/<id>.test.ts` 작성.
4. `npm run check`, `npm run dev` 로 패널·씬 확인.

### B. 시뮬레이션 값(숫자)을 패널에 보여주기
- `useBuildings().features` 로 건물 footprint(`geometry.coordinates`, 로컬 미터 `[x,y]`)·`properties.height` 를 읽습니다.
- 모델 위치는 `useSceneStore(s => s.scene.models)` → `position` 은 three 좌표이므로 `threeToLocal` 로 바꿔 거리 계산.
- 무거운 계산은 `useMemo` 로 입력(모델 위치·반경)이 바뀔 때만.

### C. 모델 재질·조명 조정
- GLB 재질은 그대로 로드됩니다(`useGLTF`). 전체 분위기는 `src/core/scene/Lights.tsx`(Sky, DirectionalLight, HemisphereLight, `/env/sky.hdr`)에서.
- 그림자: Canvas 는 `shadows="variance"`(VSM). 새 메쉬는 `castShadow`/`receiveShadow` 를 켜야 그림자에 참여.

### D. 발표 시퀀스 만들기·다듬기 (`public/presentation.json`)
1. `public/scene.json` 의 `bookmarks` 와 기존 `presentation.json` 을 읽는다. **카메라 좌표를 새로 만들지 않는다.**
2. 사용자가 준 순서(대상지·문제 → 제안 → 전/후·시뮬레이션 → 과정)에 맞춰 장을 배열하고, 장마다 `compare`(전이면 `"before"`)·`sun`(그림자 장이면) 을 둔다.
3. `title`(≤20자)·`body`(≤120자)는 화면에서 보이는 것만 쓴다. 모델 위치·반경·층수 같은 숫자는 `scene.json`·플러그인 패널 값에서 가져온다.
4. `npm run check` → `presentation.json` 오류가 0 이어야 한다. 사용자에게 "브라우저에서 `?present` 로 확인하세요" 라고 안내한다.

### E. 레이어 추가(예: 철도)
- `scripts/layer-map.ts` 의 `LAYER_MAP` 에 패턴 추가 → `scripts/import-site.ts` 에서 출력 파일 추가 → `src/shared/types.ts` 의 `LayerName` 확장 → `DrapedPolygons.tsx`/`LayersPanel.tsx` 에 표시. 테스트 `tests/scripts/layer-map.test.ts` 갱신.

## 8. 하지 말 것

- `public/scene.json`, `public/data/` 를 손으로 편집해 형식을 깨지 않기(앱이 저장 시 덮어씀).
- 배포 빌드에서 `/__dev/*` 호출 추가 금지(프로덕션에는 서버가 없음).
- `src/plugins/index.ts` 의 자동 등록 방식을 수동 import 목록으로 바꾸지 않기.
- 검증 없이 "됐습니다" 라고 말하지 않기: 명령 출력(`npm run check` 의 마지막 줄)을 함께 보여줄 것.
- `presentation.json` 의 `view` 좌표를 지어내거나 고치지 않기. 사용자가 요청하지 않은 색·이모지·장식을 더하지 않기.
