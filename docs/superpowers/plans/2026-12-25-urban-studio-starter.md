# urban-studio-starter 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 학생이 수치지도 SHP를 변환해 3D 도시를 띄우고, Rhino GLB를 배치·철거·저장하고, 플러그인으로 시뮬레이션·발표를 확장해 Cloudflare Pages로 배포하는 스타터 저장소.

**Architecture:** Node CLI(`scripts/`)가 SHP → `public/data/`(로컬 미터 좌표 GeoJSON + 높이 격자)로 변환하고 OBJ로 Rhino에 내보낸다. React+R3F 앱(`src/`)이 그 데이터를 렌더하고, 개발 서버의 vite 미들웨어가 `scene.json`·GLB를 파일로 저장한다. 플러그인은 `src/plugins/<id>/index.tsx` 자동 등록. 앱과 스크립트가 공유하는 순수 로직은 `src/shared/`.

**Tech Stack:** Node 22+, npm, TypeScript, Vite 6, React 19, @react-three/fiber 9, @react-three/drei 10, three, zustand, Tailwind v4, vitest, tsx, proj4, d3-delaunay, iconv-lite, suncalc.

**Spec:** `docs/superpowers/specs/2026-12-25-urban-studio-starter-design.md`

## Global Constraints

- Node `>=22`, Windows·macOS 모두 동작. 스크립트는 TS/JS만(bash 금지). 경로는 `node:path`로.
- Cloudflare Pages 파일당 25 MiB 제한: GLB 업로드·terrain.bin·GeoJSON 모두 이하.
- DBF 인코딩: `.cpg` 무시, 바이트로 UTF-8 유효성 검사 → 아니면 CP949.
- 좌표: 재투영 없이 원점 평행이동. 로컬 좌표 `x=E−E0, y=N−N0, z=높이`. three.js 변환 `[x, z, −y]`. OBJ도 three.js와 같은 Y-up 좌표로 쓴다.
- 건물 높이 = `max(1, 층수) × 3.5`. 층수 없음/0 → 1층.
- 지형 격자 기본 2 m, 셀 수 ≤ 4,000,000(16 MB)이 되도록 해상도 자동 증가. 등고선·표고점이 없으면 평지 + 경고.
- 편집 UI·저장·업로드는 `import.meta.env.DEV`에서만. 배포 빌드는 읽기 전용.
- 코드 주석·문서·UI 문자열은 한국어. 외부 네트워크 리소스(CDN 프리셋 등) 사용 금지.
- 커밋은 작게, 각 Task 끝에.

## Review Focus

1. 수치지도 폴더에 `.prj`가 없거나 WKT가 위경도(도 단위)인 경우 → 변환기는 명확한 한국어 오류로 중단해야 한다. (Task 3)
2. 건물 폴리곤에 구멍(안마당)이 있거나 MultiPolygon인 경우 → 압출이 뚫리고 깨지지 않아야 한다. (Task 2, Task 8)
3. 대상지가 등고선 범위 밖(볼록껍질 밖)에 걸치면 → 가장 가까운 점 높이로 채워 NaN이 없어야 한다. (Task 4)
4. 파일명에 한글·공백·괄호가 있는 GLB 드롭 → 안전한 파일명으로 저장되고 scene.json 경로가 배포에서도 열려야 한다. (Task 10)
5. 25 MiB 초과 GLB 드롭 → 거부와 함께 용량 줄이는 안내가 떠야 한다. (Task 9)

---

### Task 1: 프로젝트 스캐폴드 + CI

**Files:**
- Create: `package.json`, `tsconfig.json`, `tsconfig.scripts.json`, `vite.config.ts`, `vitest.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `.gitignore`, `.github/workflows/ci.yml`, `tests/smoke.test.ts`
- 샘플 입력: `tests/fixtures/shp/` ← `C:\Users\sinul\Code\shp2geojson\(B010)수치지도_37705072_2025_00000618928280\` 의 `N3A_E0010001.*`, `N3L_E0020000.*`, `N3P_F0020000.*` 복사(각 5파일).

**Interfaces:**
- Produces: npm 스크립트 `dev`, `build`, `preview`, `test`, `typecheck`, `import`(= `tsx scripts/import-site.ts`), `export-rhino`(= `tsx scripts/export-rhino.ts`). `engines.node >= 22`.

- [ ] **Step 1:** `npm create vite@latest . -- --template react-ts` 상당의 구조를 수동 생성(기존 docs 폴더 보존). 의존성 설치: `react react-dom three @react-three/fiber @react-three/drei zustand proj4 d3-delaunay iconv-lite suncalc` / dev: `vite @vitejs/plugin-react typescript vitest jsdom tsx tailwindcss @tailwindcss/vite @types/three @types/proj4 @types/d3-delaunay @types/suncalc @types/node`.
- [ ] **Step 2:** `tests/smoke.test.ts` — `expect(1+1).toBe(2)` 한 개. `npm test` PASS, `npm run build` 성공, `npm run typecheck`(`tsc --noEmit -p tsconfig.json`) 성공 확인.
- [ ] **Step 3:** `.github/workflows/ci.yml`: matrix `os: [windows-latest, macos-latest]`, node 22, `npm ci && npm test && npm run typecheck && npm run build`. (Task 5 이후 `npm run import -- tests/fixtures/shp --radius 300` 단계 추가.)
- [ ] **Step 4:** `.gitignore`: `node_modules dist public/data/context.obj public/data/context.mtl .DS_Store`.
- [ ] **Step 5:** Commit `chore: 프로젝트 스캐폴드`.

### Task 2: SHP/DBF 파서

**Files:**
- Create: `scripts/lib/dbf.ts`, `scripts/lib/shp.ts`, `scripts/lib/shapefile.ts`
- Test: `tests/scripts/dbf.test.ts`, `tests/scripts/shp.test.ts`

**Interfaces:**
- Produces:
  - `detectDbfEncoding(buf: Buffer): 'utf-8' | 'cp949'`
  - `readDbf(path: string): { fields: string[]; records: Record<string, string | number | null>[]; encoding: 'utf-8' | 'cp949' }` — 숫자형(N/F) 필드는 number(빈값 null), 문자열은 trim.
  - `readShp(path: string): { shapeType: number; geometries: (Geometry | null)[] }` — GeoJSON `Point | MultiLineString | MultiPolygon` (Z/M 변형 11/13/15/21/23/25 지원, Z는 버림). 폴리곤 링은 시계방향=외곽, 반시계=구멍으로 묶어 MultiPolygon 구성.
  - `readShapefile(basePath: string): Feature[]` — shp+dbf 결합, `properties = dbf record`, 원 좌표계 그대로.

- [ ] **Step 1:** 테스트 작성:
  - `detectDbfEncoding` — fixtures `N3L_E0020000.dbf` → `'cp949'`; `Buffer.from('가나다','utf-8')`를 DBF 레코드 영역에 넣은 합성 버퍼 → `'utf-8'`.
  - `readDbf('tests/fixtures/shp/N3L_E0020000')` → `fields`가 `['하천번호','명칭','구분','측량방법','UFID']`, `records.length === 82`, `records[0].하천번호 === 0`.
  - `readShp(N3A_E0010001)` → `shapeType 5`, `geometries.length 10`, 각 `type 'MultiPolygon'`, 모든 좌표가 `E 202000~205000, N 550000~553000` 범위.
  - `readShp(N3P_F0020000)` → `Point`, 314개. `readShp(N3L_E0020000)` → `MultiLineString`, 82개.
  - `readShapefile(N3P_F0020000)[0].properties.수치 === 12`.
- [ ] **Step 2:** 실행 → FAIL(모듈 없음).
- [ ] **Step 3:** 구현. DBF: 헤더 32B + 필드 디스크립터 32B×n(0x0D 종료), 레코드 길이·개수는 헤더에서; 삭제 플래그 `*` 레코드 제외. 인코딩 판별은 레코드 영역 전체를 `new TextDecoder('utf-8',{fatal:true})`로 디코드 시도. SHP: 100B 헤더(빅엔디안 길이, 리틀엔디안 타입/bbox), 레코드 헤더 8B 빅엔디안. 링 방향은 shoelace 부호.
- [ ] **Step 4:** PASS 확인. Commit `feat(scripts): SHP/DBF 파서`.

### Task 3: 좌표계·레이어 매핑·피처 변환

**Files:**
- Create: `scripts/lib/prj.ts`, `scripts/layer-map.ts`, `scripts/lib/features.ts`
- Test: `tests/scripts/prj.test.ts`, `tests/scripts/layer-map.test.ts`, `tests/scripts/features.test.ts`

**Interfaces:**
- Produces:
  - `parsePrj(wkt: string): { wkt: string; unitMeters: boolean }` — `UNIT["Meter"` 또는 `PROJECTION[` 없으면 `unitMeters=false`.
  - `toLatLon(wkt: string, E: number, N: number): { lat: number; lon: number }` (proj4(wkt,'EPSG:4326')).
  - `fromLatLon(wkt, lat, lon): { E, N }`.
  - `parseCenter(arg: string, wkt: string): { E: number; N: number }` — `"a,b"`에서 `|a|<=90 && |b|<=180` 이면 lat,lon으로 해석.
  - `LayerKey = 'buildings'|'roads'|'roadCenter'|'water'|'contours'|'spotHeights'`
  - `classifyFile(fileName: string): LayerKey | null` — 규칙: `N3A_B001*`→buildings, `N3A_A001*`→roads, `N3L_A002*`→roadCenter, `N3A_E001*|N3A_E003*|N3A_E005*`→water, `N3L_F001*`→contours, `N3P_F002*`→spotHeights. 대소문자 무시.
  - `isParcelLayer(fileName: string, fields: string[]): boolean` — 파일명에 `지적|LSMD|필지` 또는 필드에 `PNU|JIBUN`.
  - `translateFeature(f, E0, N0): Feature` (모든 좌표에 평행이동), `cropByRadius(fs, radius): Feature[]` (어느 정점이든 원점 거리 ≤ radius면 유지), `dedupeByUfid(fs): Feature[]` (`properties.UFID` 기준 첫 것 유지), `bboxOf(fs): {minX,minY,maxX,maxY}`.

- [ ] **Step 1:** 테스트:
  - 샘플 `N3A_E0010001.prj` WKT로 `toLatLon(203313, 551441)` → `lat ∈ (37.5, 37.65)`, `lon ∈ (127.0, 127.1)`; `fromLatLon` 왕복 오차 < 0.01 m.
  - `parsePrj('GEOGCS["WGS 84",...UNIT["Degree",...]]')` → `unitMeters false`.
  - `parseCenter('37.56,127.04', wkt).E ≈ 203xxx`(오차 1000 m 내), `parseCenter('203313,551441', wkt)` → 그대로.
  - `classifyFile` 6종 + `N3L_B0020000.shp` → null. `isParcelLayer('LSMD_CONT_LDREG.shp',[])` true.
  - `cropByRadius`: 원점에서 100 m 점 포함, 200 m 점 제외(radius 150). `dedupeByUfid` 중복 2→1. `translateFeature` MultiPolygon 전 좌표 이동 확인.
- [ ] **Step 2:** FAIL 확인. **Step 3:** 구현. **Step 4:** PASS. Commit `feat(scripts): 좌표계·레이어 매핑·피처 변환`.

### Task 4: 지형 격자 (shared)

**Files:**
- Create: `src/shared/terrain.ts`(격자 타입·샘플링, 앱과 공유), `scripts/lib/terrain-build.ts`
- Test: `tests/shared/terrain.test.ts`, `tests/scripts/terrain-build.test.ts`

**Interfaces:**
- Produces:
  - `type TerrainGrid = { originX: number; originY: number; cols: number; rows: number; res: number; heights: Float32Array; minZ: number; maxZ: number; flat: boolean }` (row-major, row=0이 `originY`, x=originX+col*res).
  - `sampleHeight(grid: TerrainGrid, x: number, y: number): number` — 쌍선형, 격자 밖은 가장자리 값으로 클램프.
  - `buildTerrainGrid(input: { contours: { coords: number[][]; z: number }[]; spots: { x: number; y: number; z: number }[]; bbox: {minX,minY,maxX,maxY}; res?: number }): TerrainGrid` — 등고선 2 m 간격 조밀화 + 표고점 → `d3-delaunay`. 각 삼각형을 격자 셀에 래스터라이즈(바리센트릭 보간). 껍질 밖 셀은 `delaunay.find`로 최근접점 높이. 점이 0개면 `flat=true`, 전부 0. `cols*rows > 4_000_000`이면 `res`를 ×1.5씩 키운다(안내 메시지 반환 대신 `console.warn`).
  - `floorsToHeight(floors: number | null | undefined): number` = `max(1, floors||1) * 3.5`.
  - `baseZOf(polygon: Geometry, grid): number` — 모든 정점 샘플의 최소.

- [ ] **Step 1:** 테스트:
  - 경사면: 등고선 y=0(z=0), y=100(z=10), bbox 0..100 → `sampleHeight(grid, 50, 50) ≈ 5 ± 0.3`, `(50, 150)`(범위 밖 클램프) 유한값, NaN 없음(전 셀 검사).
  - 표고점만 3개 → 삼각형 내부 값은 평면 보간값 ± 0.01; 껍질 밖 셀 유한.
  - 입력 0개 → `flat true`, 모두 0.
  - bbox 5000×5000, res 2 → 셀 수 ≤ 4,000,000이 되도록 res 증가(`res ≥ 3`).
  - `floorsToHeight(0)=3.5`, `(null)=3.5`, `(4)=14`.
- [ ] **Step 2:** FAIL. **Step 3:** 구현. **Step 4:** PASS. Commit `feat: 지형 격자 생성·샘플링`.

### Task 5: `npm run import` CLI + 샘플 데이터

**Files:**
- Create: `scripts/import-site.ts`, `scripts/lib/cli-args.ts`, `src/shared/types.ts`(SiteManifest·SceneFile 타입)
- Test: `tests/scripts/import-site.test.ts`(fixtures 폴더로 end-to-end), CI에 import 단계 추가.
- Generate: `public/data/*` (샘플: 37705072 도엽, `--center 203313,551441 --radius 500`), `public/scene.json`(빈 씬).

**Interfaces:**
- Produces `public/data/site.json`:
  ```ts
  type SiteManifest = { version: 1; generatedAt: string; sources: string[];
    crs: { wkt: string }; origin: { E: number; N: number; lat: number; lon: number };
    bbox: { minX; minY; maxX; maxY };            // 로컬 좌표
    floorHeight: 3.5;
    terrain: { file: 'terrain.bin'; originX; originY; cols; rows; res; minZ; maxZ; flat: boolean };
    layers: { buildings: 'buildings.json'; roads: 'roads.json'; water: 'water.json'; parcels: 'parcels.json'; contours: 'contours.json' };
    counts: Record<string, number>; warnings: string[] }
  ```
  - `buildings.json`: FeatureCollection, 로컬 좌표, properties = 원 속성 + `ufid`, `floors`, `height`, `baseZ`.
  - `roads/water/parcels.json`: 원 속성 + `ufid`. `contours.json`: MultiLineString + `z`.
  - `terrain.bin`: `Float32Array` little-endian raw.
  - `SceneFile = { version: 1; models: PlacedModel[]; demolished: string[]; bookmarks: Bookmark[]; disabledPlugins: string[]; plugins: Record<string, unknown> }`, `PlacedModel = { id; name; file; position: [x,y,z](three 좌표); rotationY; scale; visible }`, `Bookmark = { id; name; position: [x,y,z]; target: [x,y,z] }`.
  - CLI: `import-site <folder...> [--extra <folder>] [--center a,b] [--radius m] [--res 2] [--out public/data]`. 입력 폴더 안의 `.shp`를 재귀 탐색.

- [ ] **Step 1:** 테스트: `runImport({ folders:['tests/fixtures/shp'], out: tmpDir, radius: 300 })` → `site.json` 존재, `origin.lat ∈ (37.5,37.65)`, `water.json` features > 0, `buildings.json` features 0(픽스처에 건물 없음) + `warnings`에 '건물' 포함, `terrain.bin` 길이 = cols*rows*4. `.prj` 없는 폴더 → `Error` 메시지에 `.prj` 포함. 도 단위 prj → 오류에 `미터` 포함.
- [ ] **Step 2:** FAIL. **Step 3:** 구현(`runImport(opts)` 함수 + `main()`; 진행 로그 한국어; 끝에 레이어별 건수·경고·용량 출력; 25 MiB 초과 파일은 경고). **Step 4:** PASS.
- [ ] **Step 5:** 샘플 생성: `npm run import -- "C:\Users\sinul\Code\shp2geojson\(B010)수치지도_37705072_2025_00000618928280" --center 203313,551441 --radius 500`. `public/data` 총량 < 10 MB 확인. `public/scene.json` = 빈 SceneFile.
- [ ] **Step 6:** CI에 `npm run import -- tests/fixtures/shp --radius 300 --out tmp-data` 추가. Commit `feat(scripts): import CLI + 샘플 데이터`.

### Task 6: `npm run export-rhino` (OBJ)

**Files:**
- Create: `scripts/export-rhino.ts`, `scripts/lib/obj-writer.ts`, `src/shared/extrude.ts`(footprint → 삼각형 메쉬, 앱과 공유 가능)
- Test: `tests/scripts/obj-writer.test.ts`, `tests/shared/extrude.test.ts`

**Interfaces:**
- `extrudeFootprint(poly: Polygon|MultiPolygon(로컬), baseZ, height): { positions: Float32Array(three 좌표 x,y,z); indices: Uint32Array }` — 바닥·천장은 `three`의 `ShapeUtils.triangulateShape`(구멍 지원), 옆면은 링 변마다 사각형 2삼각형.
- `writeObj(parts: { name: string; material: string; positions: Float32Array; indices: Uint32Array }[], lines: { name: string; points: number[][] }[]): { obj: string; mtl: string }` — `o name`, `usemtl`, 정점 인덱스는 누적 오프셋(1-based), 라인은 `l`.
- CLI: `export-rhino [--data public/data] [--out public/data/context.obj]` — 지형(격자 삼각형), 건물(각각 `building_<ufid>`), 도로·수계 외곽선 라인. 좌표 = three Y-up(`x, z, -y`).

- [ ] **Step 1:** 테스트: 구멍 있는 사각 footprint 높이 3 → indices 길이가 바닥·천장·옆면 합과 일치, 모든 y가 baseZ 또는 baseZ+3. `writeObj` 2파트 → 두 번째 파트의 `f` 인덱스가 첫 파트 정점 수만큼 오프셋; `.mtl`에 재질명 2개.
- [ ] **Step 2:** FAIL. **Step 3:** 구현. **Step 4:** PASS. 샘플로 `npm run export-rhino` 실행해 파일 생성·크기 출력.
- [ ] **Step 5:** Commit `feat(scripts): Rhino용 OBJ 내보내기`.

### Task 7: 앱 코어 — 타입·스토어·로더·좌표

**Files:**
- Create: `src/core/store.ts`, `src/core/loaders/loadSite.ts`, `src/core/geo/coords.ts`, `src/core/hooks/useSite.ts`, `src/core/hooks/useTerrainHeight.ts`
- Test: `tests/core/store.test.ts`, `tests/core/coords.test.ts`

**Interfaces:**
- `localToThree([x,y,z]) => [x, z, -y]`, `threeToLocal`.
- `useSceneStore` (zustand) state: `site: SiteManifest|null`, `data: { buildings; roads; water; parcels; contours } (FeatureCollection들)`, `terrain: TerrainGrid|null`, `scene: SceneFile`, `dirty: boolean`, `selectedId: string|null`, `transformMode: 'translate'|'rotate'|'scale'`, `layerVisible: Record<'buildings'|'roads'|'water'|'parcels'|'contours', boolean>`, `compareBefore: boolean`, `sunDirection: [x,y,z]`.
  actions: `loadSite()`, `setScene(scene)`, `addModel(m)`, `updateModel(id, patch)`, `removeModel(id)`, `duplicateModel(id)`, `select(id)`, `demolish(ufid)`, `restore(ufid)`, `addBookmark(b)`, `updateBookmark`, `removeBookmark`, `moveBookmark(id, dir)`, `setPluginState(id, state)`, `setPluginEnabled(id, on)`, `markSaved()`, `setSun(dir)`, `setLayerVisible`, `setCompareBefore`.
  모든 scene 변경 액션은 `dirty=true`.
- `loadSite(base='/data/')` → fetch site.json → 레이어 json 병렬 → terrain.bin(`Float32Array`) → store.
- `useTerrainHeight(): (x: number, z: number) => number` (three 좌표 입력, 내부에서 local 변환 후 `sampleHeight`).

- [ ] **Step 1:** 테스트: `addModel` 후 `dirty true`·`models.length 1`; `demolish('a')` 두 번 → 중복 없음; `restore`; `markSaved` → `dirty false`; `localToThree([1,2,3])` → `[1,3,-2]`; `threeToLocal` 왕복.
- [ ] **Step 2:** FAIL. **Step 3:** 구현. **Step 4:** PASS. Commit `feat(app): 스토어·로더·좌표`.

### Task 8: 씬 렌더 (지형·건물·면 레이어·조명·카메라) + 앱 셸

**Files:**
- Create: `src/core/scene/Terrain.tsx`, `src/core/scene/ContourLines.tsx`, `src/core/scene/Buildings.tsx`, `src/core/scene/DrapedPolygons.tsx`, `src/core/scene/Lights.tsx`, `src/core/scene/CameraRig.tsx`, `src/core/scene/SceneRoot.tsx`, `src/ui/{AppShell,Panel,Section,Slider,Toggle,Button,Select}.tsx`, `src/core/panels/LayersPanel.tsx`, `src/core/scene/buildingGeometry.ts`
- Modify: `src/App.tsx`
- Asset: `public/env/sky.hdr` — Poly Haven CC0 1k HDR 하나(예: `kloofendal_48d_partly_cloudy_puresky_1k.hdr`) 다운로드; 실패 시 drei `<Environment>` 안에 `<Lightformer>`로 절차적 환경.
- Test: `tests/core/buildingGeometry.test.ts`

**Interfaces:**
- `buildBuildingsGeometry(features, demolished: Set<string>): { geometry: BufferGeometry; ranges: { ufid: string; start: number; count: number }[] }` — Task 6 `extrudeFootprint`로 각 건물 메쉬 생성 후 머지, `ranges`는 인덱스 구간 → `faceIndex*3`로 ufid 역조회. demolished는 제외.
- `pickBuilding(ranges, faceIndex): string|null`.
- `Buildings` 컴포넌트: `onPointerDown`으로 ufid 선택 → store `hoveredBuilding/selectedBuilding`(Task 11에서 툴팁·철거 사용).
- `Lights`: `<Sky>` + `<directionalLight castShadow>`(위치 = `sunDirection * 1000`, shadow camera는 site bbox 크기, map 2048) + `<hemisphereLight>` + `<Environment files="/env/sky.hdr" background={false}>`.
- `CameraRig`: drei `OrbitControls makeDefault`, 초기 뷰는 bbox 대각선 길이 기준; `controlsRef`를 store에 등록(`setControls(ref)`) → `getView(): {position,target}`, `setView(view, animateMs?)`.
- `DrapedPolygons({ features, color, offset })`: `ShapeGeometry` 정점 y = terrain 높이 + offset (roads 0.3, water 0.2, parcels 0.1).
- `AppShell`: 상단 툴바(제목, 저장, 모드), 우측 사이드바 320px(섹션 스택), 중앙 Canvas. Tailwind v4.

- [ ] **Step 1:** 테스트: 사각 footprint 2개(1개 demolished) → `ranges.length 1`, `pickBuilding(ranges, 0)` 해당 ufid; 구멍 있는 footprint도 `geometry.index` 존재.
- [ ] **Step 2:** FAIL. **Step 3:** 구현(Canvas `shadows`, `gl={{ preserveDrawingBuffer: true }}` 스크린샷용). 레이어 토글 패널. 건물 색 `#d8d4cc`, 지형 `#9aa58a`, 도로 `#7a7a7a`, 수계 `#6fa8dc`, 필지 선 `#c9b458`.
- [ ] **Step 4:** PASS + `npm run dev` 후 Chrome에서 샘플 대상지가 보이는지 스크린샷으로 확인(지형 기복·건물 압출·도로 면). Commit `feat(app): 씬 렌더·앱 셸`.

### Task 9: 개발 서버 저장·업로드 미들웨어

**Files:**
- Create: `scripts/vite-dev-plugin.ts`, `src/core/dev/devApi.ts`
- Modify: `vite.config.ts`
- Test: `tests/scripts/vite-dev-plugin.test.ts`(미들웨어 핸들러를 순수 함수로 분리해 테스트)

**Interfaces:**
- `handleSceneSave(body: string, publicDir): { status: number; message: string }` — JSON 파싱 실패 400; `version===1` 아니면 400; `public/scene.json` 2칸 들여쓰기 저장.
- `handleModelUpload(fileName: string, bytes: Buffer, publicDir): { status; file?: string; message }` — `safeFileName(name)`: 확장자 `.glb|.gltf`만, 한글·공백·괄호는 유지하되 `/\\:*?"<>|`는 `_`로, 같은 이름 있으면 `-2`,`-3` 접미; 크기 > 25 MiB → 413 + 메시지에 `25MB`·`줄이는 방법은 docs/rhino-export.md`.
- vite 플러그인 `devApiPlugin()`: `configureServer` 미들웨어 `POST /__dev/scene`, `POST /__dev/models`(헤더 `x-file-name` URL-encoded).
- `devApi.saveScene(scene): Promise<void>`, `devApi.uploadModel(file: File): Promise<{file: string}>` — DEV 아니면 throw.

- [ ] **Step 1:** 테스트: 잘못된 JSON → 400; 정상 → 파일 생성·내용 일치; 26 MiB 버퍼 → 413 메시지 포함; `safeFileName('내 모델 (v2).glb')` → `내 모델 (v2).glb`, `safeFileName('a:b.glb')` → `a_b.glb`, 중복 → `a_b-2.glb`, `.obj` → 400.
- [ ] **Step 2:** FAIL. **Step 3:** 구현. **Step 4:** PASS. Commit `feat(dev): scene 저장·GLB 업로드 미들웨어`.

### Task 10: 모델 배치 편집기

**Files:**
- Create: `src/core/scene/PlacedModels.tsx`, `src/core/editor/ModelDropZone.tsx`, `src/core/editor/PlaceDialog.tsx`, `src/core/editor/TransformGizmo.tsx`, `src/core/panels/ModelsPanel.tsx`, `src/core/editor/SaveControls.tsx`, `src/core/editor/placement.ts`
- Modify: `src/ui/AppShell.tsx`, `src/core/scene/SceneRoot.tsx`
- Test: `tests/core/placement.test.ts`

**Interfaces:**
- `decidePlacement(mode: 'asIs'|'camera', glbBounds: Box3, cameraTarget: [x,y,z], terrainHeightAt): { position: [x,y,z]; warning?: string }` — `asIs`: `[0,0,0]`, bounds 중심이 site bbox 밖이면 `warning` '대상지 범위 밖…'; `camera`: target의 x,z에 지면 높이, 모델 바닥(bounds.min.y)이 지면에 닿도록 y 보정.
- `groundModel(model, terrainHeightAt, boundsMinY): PlacedModel` — "지면에 놓기".
- 드롭 흐름: 파일 드롭 → `uploadModel` → GLB 로드해 bounds 계산 → `PlaceDialog`(라디오: "Rhino 맥락 좌표 그대로(기본)" / "카메라 앞 지면에 놓기") → `addModel`.
- `TransformGizmo`: drei `TransformControls` (`mode=transformMode`, 드래그 중 OrbitControls `enabled=false`), `onMouseUp`에서 `updateModel(position, rotationY, scale)`. 단축키 W/E/R, Delete, Esc 선택 해제.
- `ModelsPanel`: 목록·선택·이름 변경·표시 토글·복제·삭제·"지면에 놓기".
- `SaveControls`: 저장 버튼(dirty면 강조), Ctrl+S, `beforeunload` 경고. DEV 아니면 렌더 안 함(배포 읽기 전용).

- [ ] **Step 1:** 테스트: `decidePlacement('camera', bounds(min.y=-1), target [10,0,10], h=()=>5)` → position `[10, 6, 10]`; `asIs` + 범위 밖 bounds → warning 존재.
- [ ] **Step 2:** FAIL. **Step 3:** 구현. **Step 4:** PASS + Chrome에서 임의 GLB(three 예제 GLB 또는 간단 박스 GLB를 `tests/fixtures/box.glb`로 생성) 드롭 → 이동 → 저장 → `public/scene.json` 갱신 확인 → `npm run build && npm run preview`에서 같은 위치에 보이는지 확인. Commit `feat(app): 모델 드롭·편집·저장`.

### Task 11: 건물 철거·툴팁

**Files:**
- Create: `src/core/panels/BuildingInfo.tsx`, `src/core/panels/DemolishedPanel.tsx`
- Modify: `src/core/scene/Buildings.tsx`
- Test: `tests/core/store.test.ts`(철거 액션은 Task 7에서 검증됨 — 여기선 compare 상호작용만 추가)

- [ ] **Step 1:** 테스트 추가: `demolish('x')` 후 `setCompareBefore(true)` → 셀렉터 `visibleDemolished(state)`가 빈 Set(전 상태에선 건물 복원), `false`면 `{'x'}`.
- [ ] **Step 2:** FAIL. **Step 3:** 구현: 건물 클릭 → 사이드바 `BuildingInfo`(명칭·용도·층수·높이) + "철거" 버튼(DEV만). `Buildings`는 `visibleDemolished`로 지오메트리 재생성(useMemo). `DemolishedPanel`: 철거 목록·"복원". **Step 4:** PASS + Chrome 확인. Commit `feat(app): 건물 철거·정보 패널`.

### Task 12: 플러그인 시스템·훅

**Files:**
- Create: `src/plugins/types.ts`, `src/plugins/index.ts`, `src/plugins/PluginPanels.tsx`, `src/plugins/PluginScenes.tsx`, `src/core/panels/PluginsPanel.tsx`, `src/core/hooks/{useSunLight,useCamera,useBuildings,useScreenshot}.ts`, `src/core/scene/ScreenshotBridge.tsx`, `src/plugins/_example/index.tsx`(주석 많은 최소 예시, `order 999`, 기본 비활성)
- Test: `tests/plugins/registry.test.ts`

**Interfaces:**
- `definePlugin(def: { id: string; title: string; order?: number; defaultEnabled?: boolean; Panel?: React.FC; Scene?: React.FC }): PluginDef`
- `plugins: PluginDef[]` — `import.meta.glob('./*/index.tsx', { eager: true })`, `order` 오름차순, id 중복이면 throw.
- `usePluginState<T>(id, defaults: T): [T, (patch: Partial<T>) => void]` — `scene.plugins[id]` 읽기/쓰기(dirty 반영).
- `useSunLight(): { direction: [x,y,z]; setDirection(dir) }`, `useCamera(): { getView(); setView(view, animateMs?) }`, `useBuildings(): { features; demolished }`, `useScreenshot(): () => Promise<Blob>` (`gl.render` 후 `canvas.toBlob`).
- `PluginsPanel`: 플러그인 목록 + 켜기/끄기(`scene.disabledPlugins`).

- [ ] **Step 1:** 테스트: 레지스트리가 `_example`을 포함하고 order 정렬; `usePluginState`를 스토어로 직접 검증(`setPluginState('x',{a:1})` → `scene.plugins.x.a===1`, dirty).
- [ ] **Step 2:** FAIL. **Step 3:** 구현. **Step 4:** PASS. Commit `feat(plugins): 플러그인 시스템·공용 훅`.

### Task 13: tour 플러그인 (북마크 투어·스크린샷)

**Files:**
- Create: `src/plugins/tour/index.tsx`, `src/plugins/tour/useTourPlayer.ts`
- Test: `tests/plugins/tour.test.ts`

**Interfaces:**
- `interpolateView(a: View, b: View, t: number): View` (선형, t∈[0,1] 클램프), `nextIndex(i, len, dir)` 순환.
- Panel: "현재 뷰 저장"(DEV만 편집, 배포에선 목록·이동·재생만), 목록(이름 편집·위/아래·삭제·클릭 이동), "재생"(1.5 s 보간, ←/→ 키), "스크린샷 저장"(PNG `urban-studio-<bookmark|now>.png` 다운로드).

- [ ] **Step 1:** 테스트: `interpolateView` 중간값, `nextIndex(2,3,1)===0`. **Step 2:** FAIL. **Step 3:** 구현. **Step 4:** PASS + Chrome 확인(배포 빌드에서도 재생 동작). Commit `feat(plugins): tour`.

### Task 14: shadow 플러그인 (그림자·일조)

**Files:**
- Create: `src/plugins/shadow/index.tsx`, `src/plugins/shadow/sun.ts`
- Test: `tests/plugins/sun.test.ts`

**Interfaces:**
- `sunDirection(date: Date, lat: number, lon: number): [x,y,z] | null` — `suncalc.getPosition` → 고도·방위 → three 방향(y=sin(alt), x=−sin(az)·cos(alt)… suncalc 방위는 남=0, 서=+; 북=−z, 동=+x로 환산). 고도 < 0이면 null(밤).
- 상태 `{ date: 'YYYY-MM-DD', hour: number(0~24, 0.25 단계) }` 기본 `2027-06-21`, `14`. Panel: 날짜 입력·시각 슬라이더·"현재 시각" 버튼·"하지/동지" 프리셋. Scene: 상태 변경 시 `setDirection`; 밤이면 조명 약화.

- [ ] **Step 1:** 테스트: 2027-06-21 12:30 KST(`new Date('2027-06-21T12:30:00+09:00')`), lat 37.56 lon 127.04 → y > 0.9(거의 천정), z 성분 < 0(남쪽 하늘이라 그림자는 북쪽; 방향 벡터는 태양 쪽을 가리키므로 z<0 확인은 부호 규약에 맞춰 기록); 00:00 → null.
- [ ] **Step 2:** FAIL. **Step 3:** 구현. **Step 4:** PASS + Chrome에서 시각 슬라이더로 그림자가 도는지 확인. Commit `feat(plugins): shadow`.

### Task 15: compare 플러그인 (전/후)

**Files:**
- Create: `src/plugins/compare/index.tsx`
- Modify: `src/core/scene/PlacedModels.tsx`(`compareBefore`면 전부 숨김)

- [ ] **Step 1:** Panel: 큰 토글 "시설물 전 / 후", 단축키 `B`. `setCompareBefore`. Buildings는 Task 11 셀렉터로 복원.
- [ ] **Step 2:** Chrome 확인(철거 건물 복원 + 모델 숨김). Commit `feat(plugins): compare`.

### Task 16: 문서

**Files:**
- Create: `README.md`, `AGENTS.md`, `docs/data-guide.md`, `docs/rhino-export.md`, `docs/plugin-guide.md`, `docs/deploy-guide.md`, `LICENSE`(MIT)

- [ ] **Step 1:** `README.md` — 순서: ① 준비(Node 22, Git, VS Code, ChatGPT/Codex) ② 템플릿으로 내 저장소 만들기 ③ `npm install` ④ 수치지도 받기(→data-guide) ⑤ `npm run import -- <폴더> --center <위도,경도> --radius 800` ⑥ `npm run dev` ⑦ `npm run export-rhino` → Rhino 작업(→rhino-export) ⑧ GLB 드롭·배치·철거·저장 ⑨ 플러그인(→plugin-guide) ⑩ 배포(→deploy-guide) ⑪ 문제 해결 + 각 단계 "ChatGPT에 이렇게 물어보세요" 프롬프트.
- [ ] **Step 2:** `AGENTS.md` — 구조도, 명령, 데이터 파일 계약(site.json·scene.json), 플러그인 계약·훅 목록·예시 코드, 규약(한국어·Tailwind·core 수정 최소화·네트워크 리소스 금지·25 MiB), 자주 하는 요청의 작업 절차(새 플러그인 추가 / 시뮬레이션 값 패널 표시 / 재질 조정).
- [ ] **Step 3:** `docs/rhino-export.md` — OBJ Import(Y→Z 매핑 기본값 확인), 단위 m, 모델만 선택 Export glTF/GLB(재질 PBR·텍스처 임베드·메쉬 설정), 25 MiB 줄이기(텍스처 2k 이하·메쉬 단순화·Draco 미사용), 축 검증 절차(원점 박스 왕복).
- [ ] **Step 4:** `docs/data-guide.md`(map.ngii.go.kr 수치지도 v2 다운로드·로그인·도엽 찾기·압축 해제·여러 도엽), `docs/plugin-guide.md`, `docs/deploy-guide.md`(GitHub 템플릿 → Cloudflare Pages: Framework Vite, build `npm run build`, output `dist`, Node 22 환경변수 `NODE_VERSION=22`).
- [ ] **Step 5:** Commit `docs: 학생·AI용 문서`.

### Task 17: 통합 검증·마무리

- [ ] **Step 1:** `npm test && npm run typecheck && npm run build` 전부 PASS.
- [ ] **Step 2:** 빈 폴더에서 `git clone` → `npm ci` → `npm run import -- tests/fixtures/shp --radius 300` → `npm run dev` 가 Windows에서 동작하는지 재현.
- [ ] **Step 3:** `npm run preview`에서 편집 UI가 숨겨지고 모델·철거·북마크가 그대로 보이는지 Chrome 스크린샷.
- [ ] **Step 4:** GitHub 공개 저장소 생성·푸시·템플릿 설정·CI 통과 — **사용자 승인 필요 항목**(저장소 이름·조직). Cloudflare Pages 연결도 사용자 계정 필요.
- [ ] **Step 5:** 사용자 수동 검증 목록 작성: Mac에서 Task 17-2 재현, Rhino에서 context.obj Import → 박스 GLB Export → 드롭 왕복 위치 확인.
