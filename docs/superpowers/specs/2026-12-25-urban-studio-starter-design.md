# urban-studio-starter 설계 문서

작성일: 2026-12-25 · 상태: 빌더 검토 반영, 승인 대기 · 첫 수업: 2027-01-05

## 1. 의도와 이유

건축 수업(2주, 2027년 1월)에서 학생이 자기 공공시설물 설계안을 **실제 도시 맥락 위에 놓고** 보고, 시뮬레이션하고, 발표하기 위한 **스타터 저장소**다.

- 학생: 코딩 경험이 없거나 적음. 개인 노트북(Windows/Mac), Rhino 8 보유, Node·Git·터미널 사용 가능, ChatGPT Pro(Codex)를 한 달 제공받음.
- 학생은 코드를 읽지 않는다. ChatGPT/Codex에게 시켜서 고치고 확장한다. 따라서 이 저장소는 **AI가 읽고 확장하기 좋은 구조**여야 한다.
- 교사(사용자)가 제공하는 것: 잘 돌아가는 뼈대. 학생이 AI로도 해결하기 어려운 부분(SHP 변환, 좌표 정합, 지형 생성, 건물 압출, 모델 배치·저장)은 **완성해서** 준다.
- 학생이 채우는 것: 시뮬레이션·발표 기능(플러그인). 예시 플러그인 3종을 본보기로 넣는다.

## 2. 목표 / 비목표 / 금지

**목표**
1. `git clone → npm install → npm run import <수치지도 폴더> → npm run dev` 네 단계로 자기 대상지가 3D로 뜬다.
2. Rhino에서 내보낸 GLB를 끌어다 놓고 위치·회전·크기를 편집하고 저장하면, 배포된 페이지에도 그대로 나온다.
3. 재질이 Rhino에서 보던 것과 비슷하게 보인다(PBR 재질·텍스처 유지).
4. 플러그인 폴더에 파일을 추가하면 UI와 씬에 자동으로 붙는다. 예시 3종: 그림자·일조 / 전·후 비교 / 카메라 투어+스크린샷.
7. `npm run export-rhino`로 대상지 맥락(지형+건물+도로·수계 선)을 OBJ로 내보내 Rhino에서 그 위에 설계한다. 그 좌표계로 모델링한 GLB는 드롭 시 자동으로 제자리에 놓인다.
8. 기존 건물을 클릭해 철거(숨김)할 수 있고, 철거 상태는 scene.json에 저장돼 배포에 반영된다.
5. GitHub 푸시 → Cloudflare Pages 자동 배포로 각자 발표용 웹페이지를 갖는다.
6. README·AGENTS.md·가이드 문서가 학생과 AI 양쪽의 교재 역할을 한다.

**비목표**
- 서버, 로그인, DB, 멀티유저, 실시간 협업, VR, 모바일 최적화.
- 바람·소음·군중 흐름 같은 물리 엔진 기반 시뮬레이션(학생 확장 영역).
- 필지(연속지적도) 자동 다운로드. 수치지도에는 필지가 없다. 별도 SHP를 넣으면 읽히도록만 한다(아래 5.2).
- 옵티콘 제품(igloo/spinningtable) 디자인 시스템·배포 체계 이식. 교재용이라 적용하지 않는다.

**금지(이러면 실패)**
- 학생이 코드 구조를 이해해야만 기능을 추가할 수 있는 상태.
- 특정 OS에서만 도는 스크립트(bash 전용 등).
- 배포된 페이지에서 모델이 안 보이거나 위치가 틀어지는 것.
- 수치지도 한글 속성이 깨지는 것.

## 3. 제약

- **기한 11일**(2027-01-05 배포). 범위를 좁게, 핵심 경로를 먼저.
- Node 22 LTS, Windows·macOS 모두에서 동작. 스크립트는 Node(TypeScript/JS)로만 작성.
- **Cloudflare Pages 파일당 25 MiB 제한.** GLB·지형·GeoJSON 모두 이 이하.
- 수치지도 속성은 CP949(가끔 UTF-8). `.cpg`는 신뢰하지 않고 바이트를 보고 판별(기존 `shp2geojson/main.py` 방식).
- 좌표계: 수치지도 `.prj` = Korea 2000 / Central Belt 2010(EPSG:5186). 다른 원점(서부·동부)도 `.prj`로 처리.
- 학생마다 대상지가 다르다. 변환은 학생이 직접 실행한다. 대상지가 도엽 경계에 걸칠 수 있다.
- 저장소·배포는 public. 수치지도 변환 결과와 샘플을 public 저장소에 올리는 데 문제 없음(사용자 확인).
- 검증 환경: 사용자가 Windows·Mac 모두 보유 → 양쪽에서 수동 검증 가능. CI(windows+macos 러너)도 필수 범위.

## 4. 구현 방식 비교 (사용자 선택: 2안)

| 안 | 내용 | 장점 | 단점 |
|---|---|---|---|
| 1안 | 순수 three.js + Vite, 플러그인=JS 모듈 | 개념 최소, 초보가 읽기 쉬움 | UI 빈약, 제품 코드와 공유 불가 |
| **2안(선택)** | React 19 + Vite + TypeScript + react-three-fiber + drei + zustand | UI 패널 깔끔, Codex가 잘 다룸, 옵티콘 제품 스택과 동일 | 추상화 3겹(JSX·훅·R3F) |
| 3안 | 단일 HTML + CDN | 설치 불필요 | 플러그인·배포·GLB 관리 어려움 → 탈락 |

선택 이유: 학생은 코드를 읽지 않고 AI가 쓴다. AI는 React+R3F를 잘 다루고, UI 품질과 제품 흡수 가능성이 1안보다 낫다.

## 5. 결정된 설계

### 5.1 저장소 구조

```
urban-studio-starter/
  README.md              # 학생용 교재(설치→변환→배치→플러그인→배포)
  AGENTS.md              # Codex/ChatGPT용 지침(구조·규약·플러그인 계약·금지사항)
  docs/
    data-guide.md        # 수치지도 내려받기(map.ngii.go.kr), 폴더 구조, 좌표계
    rhino-export.md      # Rhino 8 → GLB 내보내기 설정(단위 m, 재질, 25MB)
    plugin-guide.md      # 플러그인 작성법 + 예시 요청 프롬프트
    deploy-guide.md      # GitHub → Cloudflare Pages
  scripts/
    import-site.ts       # npm run import <folder...> [--extra <folder>] [--center E,N|lat,lon] [--radius m] [--res 2]
    export-rhino.ts      # npm run export-rhino → public/data/context.obj (+ .mtl)
  public/
    data/                # 변환 결과(학생 커밋 대상)
      site.json          # 매니페스트: crs, origin(E,N), lat/lon, bbox, 지형 격자 메타, 레이어 목록
      buildings.json     # 로컬 좌표 GeoJSON + height, floors, baseZ, 속성
      roads.json / water.json / parcels.json
      terrain.bin        # Float32 높이 격자(row-major), 메타는 site.json
    models/              # 학생 GLB
    scene.json           # 배치·북마크·플러그인 설정(학생 커밋 대상)
    sample/              # 동봉 샘플 대상지(37705072 도엽 일부 500 m×500 m 크롭)
  src/
    main.tsx, App.tsx
    core/
      store.ts           # zustand: site, scene, selection, editMode, pluginState
      loaders/           # site.json/terrain.bin/geojson/glb 로더
      scene/             # Terrain, Buildings, Roads, Water, Parcels, PlacedModels, Lights, Sky
      editor/            # ModelDropZone, TransformGizmo(drei TransformControls), 지면 스냅
      dev/               # 개발 서버 전용 저장·업로드 클라이언트
      geo/               # 로컬 좌표↔three 좌표, 지형 높이 샘플링
    plugins/
      index.ts           # import.meta.glob('./*/index.tsx', {eager:true}) 자동 등록
      types.ts           # definePlugin 계약
      shadow/ compare/ tour/
    ui/                  # Panel, Slider, Toggle, Button, Select, Section (Tailwind v4)
  vite.config.ts         # devServerPlugin: POST /__dev/scene, /__dev/models
  tests/                 # vitest: 변환기(인코딩·좌표·높이·압출), 플러그인 등록
```

### 5.2 변환기 `npm run import`

- 입력: 수치지도 폴더 **1개 이상**(압축 해제된 것). 여러 도엽을 병합하고 `UFID`로 중복 피처를 제거한다. `--extra <폴더>`로 연속지적도 등 추가 SHP 폴더를 받는다.
- 원점: `--center E,N`(TM) 또는 `--center lat,lon`으로 지정. 생략하면 입력 전체 bbox 중심. `--radius <m>`로 원점 기준 원형 크롭(용량 절감, 샘플 생성에도 사용). README 1단계에서 학생에게 대상지 중심을 네이버/카카오 지도 위경도로 찍어 오게 한다.
- 레이어 매핑(파일명 코드 기준, 샘플 도엽에서 확인함):
  - 건물 `N3A_B001*` (면) — 속성 `층수`(N). 0/빈값 → 1층. 높이 = 층수 × 3.5 m(상수, site.json에 기록).
  - 도로 `N3A_A001*` (면, 도로경계). 보조로 `N3L_A002*`(중심선, `도로폭`)는 저장만 한다.
  - 수계 `N3A_E001*`(하천경계), `N3A_E003*`, `N3A_E005*`(호소·저수지) → water.
  - 지형 `N3L_F001*` 등고선(`등고수치`), `N3P_F002*` 표고점(`수치`).
  - 필지: `--extra` 폴더에서 필지로 보이는 면 레이어(파일명에 `지적`/`LSMD`/`필지` 또는 속성에 `JIBUN`/`PNU`) → parcels. 없으면 빈 파일.
  - 매핑 표는 `scripts/layer-map.ts` 한 파일에 두어 AI가 고치기 쉽게 한다.
- 좌표: `.prj`를 proj4로 파싱해 미터 TM 좌표임을 확인. **재투영하지 않고** 원점으로 평행이동(원점 E0,N0은 site.json에 기록). three.js 변환은 앱에서 `x=E−E0, z=−(N−N0), y=높이`. 원점의 위경도(lat/lon)를 proj4 역변환으로 구해 site.json에 기록(태양 위치용).
- 지형: 등고선 정점을 2 m 간격으로 조밀화 + 표고점 → Delaunay(`d3-delaunay`) TIN → 정규 격자(기본 2 m, `--res`)로 샘플링 → `terrain.bin`. 격자가 2,000×2,000(16 MB)을 넘으면 해상도를 자동으로 키워 25 MB 이하를 지킨다. 등고선이 전혀 없으면 평지(0 m)로 생성하고 경고.
- 건물 baseZ = 외곽선 정점에서 샘플한 지형 높이의 최소값. 압출은 앱에서 baseZ부터 baseZ+height.
- 도로·수계·필지는 지형 위에 얇게 띄워 그린다(z-fighting 방지 오프셋, 앱에서 지형 높이 샘플링해 드레이프).
- 인코딩: DBF 바이트를 직접 읽어 UTF-8 유효성 검사 → 아니면 CP949(`iconv-lite`). SHP 파싱은 `shpjs` 또는 직접 파서(빌더 선택).
- 출력 GeoJSON은 로컬 미터 좌표(비표준이지만 앱 전용). 원 속성은 모두 보존.

### 5.2b Rhino 맥락 내보내기 `npm run export-rhino`

- `public/data/` 변환 결과를 읽어 `public/data/context.obj`(+`.mtl`)를 만든다. OBJ는 Rhino 8이 바로 열고, 작성이 단순하다(의존성 없음).
- 내용: 지형 메쉬(격자 → 삼각형), 건물 압출 메쉬(건물마다 그룹 `g building_<UFID>`), 도로·수계 외곽선은 폴리라인(`l`)로. 레이어 구분을 위해 그룹/재질명으로 나눈다.
- **좌표계 = 웹 로컬 좌표와 동일**: 원점 = site.json origin, 단위 m, X=동, Y=북, Z=위(Rhino 기준). 앱에서 three.js로 올릴 때 Y/Z 축을 바꾼다(`x=E, y=Z(높이), z=−N`).
- 학생 워크플로: OBJ를 Rhino에 Import → 그 위에서 설계 → 모델만 선택해 GLB Export(Y-up 옵션은 Rhino glTF 기본값 사용, 변환기 쪽에서 축 처리 확인) → 웹에 드롭.
- 드롭 규칙: 드롭 다이얼로그에서 "Rhino 맥락 좌표 그대로"(기본, 변환 없음 → 제자리) / "카메라 앞 지면에 놓기"(모델 바닥 중심을 원점으로 모델링한 경우) 중 선택. GLB의 bounding box 중심이 원점에서 지형 범위 밖이면 경고.
- `context.obj`는 `.gitignore`(용량, 재생성 가능).

### 5.3 씬과 렌더링

- Canvas(R3F) + `OrbitControls`(기본) + 1인칭 걷기 모드는 비목표(학생 플러그인 후보).
- 조명: `Sky` + `DirectionalLight`(그림자 캐스팅, 플러그인이 위치를 바꿀 수 있음) + `HemisphereLight`. PBR 재질을 위해 `public/env/*.hdr` 소형 HDR 1개 동봉(CC0) → drei `Environment files=`. 네트워크 프리셋은 쓰지 않는다(오프라인·배포 안정성).
- 지형: 높이 격자 → `PlaneGeometry` 정점 변위, 단색 머티리얼 + 등고선 라인 오버레이(토글).
- 건물: footprint → `ExtrudeGeometry`, 모든 건물을 하나의 머지드 지오메트리로(성능). 정점 속성에 feature index를 심어 클릭 시 개별 건물 식별. 클릭 시 속성(명칭·용도·층수) 툴팁 + **"철거" 버튼**. 철거된 건물은 `scene.demolished: [UFID...]`에 기록되고 렌더에서 제외(머지드 지오메트리 재생성 또는 인덱스 마스킹, 빌더 선택). 철거 취소 목록 제공.
- 도로·수계·필지: 면 → 지형 드레이프 메쉬, 색만 다름. 레이어 토글 패널.
- 모델: `useGLTF`로 로드, `scene.json`의 position/rotationY/scale 적용. 그림자 캐스트/리시브 on.

### 5.4 편집과 저장

- 개발 서버(`npm run dev`)에서만 편집 UI 활성. 배포 빌드에서는 편집 UI를 숨기고 `scene.json`을 읽기만 한다(`import.meta.env.DEV`).
- GLB 드롭 → `POST /__dev/models`(vite 플러그인이 `public/models/`에 저장, 25 MiB 초과 시 거부+안내) → scene에 항목 추가, 카메라 중심 지면 위에 놓임.
- 선택한 모델에 drei `TransformControls`(이동/회전/스케일 모드 단축키 W/E/R). "지면에 놓기" 버튼: 지형 높이 샘플링으로 y 설정. 삭제, 복제, 이름 변경.
- "저장" 버튼 → `POST /__dev/scene` → `public/scene.json` 기록. 미저장 변경 표시. Ctrl+S.
- `scene.json` 스키마(버전 필드 포함):
  ```json
  { "version": 1,
    "models": [{ "id": "m1", "name": "pavilion", "file": "models/pavilion.glb",
                 "position": [x, y, z], "rotationY": 0, "scale": 1, "visible": true }],
    "demolished": ["1000037705072B00110000000000000123"],
    "bookmarks": [{ "id": "b1", "name": "입구", "position": [..], "target": [..] }],
    "plugins": { "shadow": { "date": "2027-06-21", "hour": 14 } } }
  ```

### 5.5 플러그인 계약

```ts
export default definePlugin({
  id: 'shadow', title: '그림자·일조', order: 10,
  Panel: () => JSX,   // 우측 사이드바 섹션(선택)
  Scene: () => JSX,   // Canvas 안에 렌더(선택)
});
```
- `src/plugins/<id>/index.tsx` 를 만들면 자동 등록. 레지스트리 수정 불필요.
- 플러그인이 쓰는 훅(core에서 제공, 문서화): `useSite()`(매니페스트·lat/lon), `useSceneStore()`(models·bookmarks·pluginState·set), `useTerrainHeight(x,z)`, `useSunLight()`(DirectionalLight ref·방향 설정), `useCamera()`(현재 뷰 get/set·애니메이션), `useBuildings()`(머지드 메쉬·feature 조회), `captureScreenshot()`.
- 플러그인 상태는 `scene.plugins[id]`에 넣으면 저장·배포에 포함된다.
- 플러그인 on/off 목록 패널.

예시 플러그인:
1. **shadow**: 날짜·시각 슬라이더 → `suncalc`로 태양 고도/방위(site lat/lon) → DirectionalLight 이동, 하늘색 연동. 결과는 시각적 확인(정량 일조시간은 비목표).
2. **compare**: "시설물 전/후" 토글 — 후: 모델 표시+철거 건물 숨김 / 전: 모델 숨김+철거 건물 복원. 선택적으로 모델 그룹 지정.
3. **tour**: 현재 뷰 북마크 추가·이름·순서, 재생(카메라 보간), 키보드 ←/→, 스크린샷 PNG 저장. 배포 페이지에서도 동작(발표용).

### 5.6 문서

- README.md: 학생 순서대로. 각 단계에 "막히면 ChatGPT에 이렇게 물어보세요" 프롬프트 예시.
- AGENTS.md: 구조·명령·플러그인 계약·훅 목록·규약(한국어 주석, Tailwind 토큰, 파일 위치)·하지 말 것(core 수정 금지 권고, 외부 네트워크 리소스 금지, 25 MiB).
- docs/rhino-export.md: Rhino 8 `Export` → glTF/GLB, 단위 m, 원점은 모델 바닥 중심, 재질은 PBR(Physically Based) 권장, 텍스처 임베드, 메쉬 품질, 용량 줄이기.
- docs/deploy-guide.md: GitHub 저장소 생성(포크/템플릿) → Cloudflare Pages 연결(빌드 `npm run build`, 출력 `dist`) → URL 확인. 교사 원본 저장소는 GitHub **템플릿 저장소**로 두고 학생은 "Use this template"(포크보다 단순). 서로 공유는 각자 GitHub 링크와 배포 URL로.

### 5.7 품질과 검증

- vitest: 변환기(인코딩 판별, 좌표 평행이동, 등고선→격자 높이, 층수→높이, 크롭), 플러그인 자동 등록, scene.json 직렬화.
- `tsc --noEmit` + eslint 기본. CI(GitHub Actions)로 `npm test && npm run build` — Cloudflare가 빌드 실패를 알려주긴 하나 학생이 PR을 낼 때 깨짐을 미리 막는다.
- 수동 스모크: 샘플 데이터로 `dev`→GLB 드롭→저장→`build`→`preview`에서 동일하게 보이는지.
- Windows·macOS 양쪽에서 `npm run import`·`export-rhino`·`dev` 수동 확인(사용자 Mac 보유). CI는 windows-latest + macos-latest 매트릭스에서 샘플 import + test + build.
- Rhino 8에서 context.obj Import → GLB Export → 웹 드롭 왕복 시 위치가 맞는지 확인(축 변환 검증, 필수).

## 6. 범위 우선순위 (11일)

1. **필수(1/5까지)**: 변환기(건물·도로·수계·지형, 다중 도엽, center/radius), export-rhino, 씬 렌더, GLB 드롭·편집·저장, 건물 철거, 배포 빌드, CI, README/AGENTS/가이드 4종, 샘플 데이터, 플러그인 시스템 + tour.
2. **그다음**: shadow, compare, 건물 툴팁, 레이어 토글.
3. **나중**: 필지(`--extra`), HDR 환경맵 교체 UI, 1인칭 모드.

## 7. 빌더 검토 후 결정 이력 (2026-12-25)

- Rhino 맥락 내보내기: 사용자 요청으로 필수 범위에 포함(5.2b).
- 기존 건물 철거: 사용자 확인으로 포함(5.3, scene.demolished).
- 공개 저장소·수치지도 재배포: 문제 없음(사용자 확인). 템플릿 저장소 public.
- Mac 검증: 사용자 Mac 보유 → 수동 + CI 양쪽.
- (Claude 결정) 다중 도엽 병합·`--center`·`--radius` CLI, CI 필수 승격, OBJ 포맷 선택, 드롭 시 좌표 규칙.

## 8. 빌더에게 맡기는 것

- SHP 파서 선택(`shpjs` vs 직접), TIN/격자 보간 세부, 지형 격자 기본 해상도(2 m 제안), 드레이프 오프셋 값.
- UI 레이아웃·색(사이드바 우측 고정, 상단 툴바 정도만 정함), 아이콘.
- 머지드 지오메트리 구현 방식(철거 반영 방법 포함), LOD 필요 여부.
- OBJ 작성 세부(면 방향, mtl 색).
- 테스트 픽스처 크기(샘플 크롭 반경).
- 패키지 매니저는 npm(학생 설치 단순화). lint 규칙 세부.
