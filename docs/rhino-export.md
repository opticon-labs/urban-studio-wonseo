# Rhino ↔ 웹 왕복: 맥락 가져오기와 GLB 내보내기

## 0. 한 장 요약

| | 설정 |
|---|---|
| Rhino 파일 단위 | **미터(m)** |
| 맥락 가져오기 | `npm run export-rhino` → `public/data/context.obj` → Rhino **File > Import** (기본 옵션) |
| 모델 내보내기 | 내 모델만 선택 → **File > Export Selected** → `glTF Binary (*.glb)` |
| 재질 | **Physically Based(PBR)** 재질, 텍스처는 파일에 포함(임베드) |
| 파일 크기 | **25 MB 이하** |
| 웹에서 배치 | 드롭 → "Rhino 맥락 좌표 그대로" (제자리에 놓임) |

## 1. 맥락(지형·건물·도로) 가져오기

```bash
npm run export-rhino
```

`public/data/context.obj` 와 `context.mtl` 이 생깁니다(변환 범위가 넓으면 수십 MB). git 에는 올라가지 않습니다(`.gitignore`).

Rhino 8:
1. 새 파일을 **Large Objects - Meters** 템플릿으로 만듭니다(또는 `Units` 명령으로 모델 단위를 Meters 로).
2. **File > Import** → `context.obj` 선택.
3. OBJ Import 옵션 창은 **기본값 그대로 OK**. 특히 *"Map OBJ Y to Rhino Z"* 가 켜져 있어야 합니다(기본 켜짐). 이 옵션이 웹의 Y-up 좌표를 Rhino 의 Z-up 으로 바꿉니다.
4. `terrain`, `building_*`, `road_*`, `water_*` 이름의 오브젝트가 들어옵니다(Import 옵션에 따라 레이어 또는 그룹으로). 건물은 지형 위에 떠 있는 상자, 도로·하천은 지형에 붙은 선입니다.

가져온 맥락의 **원점(0,0,0)** 이 변환할 때 준 `--center` 지점(지반고 0 기준은 해발 m 그대로)입니다. 지형 높이는 해발고도(m)이므로 Z 가 20~40 같은 값으로 보이는 게 정상입니다.

> 꼭 확인: 가져온 뒤 `Top` 뷰에서 북쪽이 위로 가는지, 건물이 땅 위에 서 있는지. 뒤집혀 보이면 Import 옵션의 Y→Z 매핑을 확인하세요.

## 2. 시설물 모델링

- 맥락 레이어는 **잠그고(Lock)** 그 위에 모델링합니다. 맥락 자체를 수정해도 웹에는 반영되지 않습니다(기존 건물 철거는 웹에서 클릭으로).
- 대지 안 지형 위에 바로 올리면 됩니다. 지형 높이에 맞춰 바닥을 두세요(웹에서 **지면에 놓기** 로 다시 맞출 수도 있음).
- 메쉬든 NURBS 든 상관없습니다. 내보낼 때 메쉬로 변환됩니다.

### 재질
- **Rendering 탭 → Materials → + → Physically Based** 로 만든 재질을 쓰세요. 기본 Custom 재질도 변환되지만 PBR 이 웹과 가장 비슷하게 나옵니다.
- 색·거칠기(Roughness)·금속성(Metallic)·투명(Opacity) 이 그대로 넘어갑니다. 유리는 Opacity 0.3 정도, Transmission 은 지원이 제한적입니다.
- 텍스처 이미지는 **2048×2048 이하** 로. 4k 텍스처 서너 장이면 25 MB 를 넘깁니다.
- 재질은 **오브젝트 또는 레이어**에 지정. 블록 안 재질도 됩니다.

## 3. GLB 내보내기

1. 내보낼 **내 모델만 선택**(맥락 레이어는 잠겨 있어 선택 안 됨).
2. **File > Export Selected** → 파일 형식 **glTF Binary (*.glb)** → 파일명 영문 권장(한글도 됩니다) → 저장.
3. glTF 옵션 창:
   - **Export materials** 켬, **Use display color for objects with no material** 켬.
   - **Export textures / embed** (텍스처를 파일 안에 포함) 켬.
   - **Draco compression 끄기** — 웹 로더가 Draco 디코더를 내려받아야 해서(외부 네트워크 금지) 지원하지 않습니다.
   - **Export layers as nodes** 켜도 무방.
   - Mesh 설정: 기본(Jagged & faster)으로 충분. 곡면이 각져 보이면 *Smooth & slower* 로.
4. 파일 크기 확인: 25 MB 를 넘으면 §5.

**좌표**: Rhino 의 glTF Export 는 Z-up → Y-up 변환을 자동으로 합니다(단위 m). 변환하지 마세요. 웹에서 드롭 후 **"Rhino 맥락 좌표 그대로"** 를 고르면 Rhino 에 있던 자리에 그대로 놓입니다.

## 4. 웹에 올리기

`npm run dev` 화면에 GLB 를 드래그 → 대화상자:

- **Rhino 맥락 좌표 그대로(기본)**: context.obj 위에서 모델링한 경우. 위치 (0,0,0), 회전 0, 크기 1.
- **카메라 앞 지면에 놓기**: 원점 근처에 독립적으로 모델링한 경우(모델 바닥 중심이 원점이면 가장 좋음). 이후 기즈모 `W`/`E`/`R` 로 옮깁니다.

저장(`Ctrl+S`)하면 GLB 는 `public/models/`, 배치는 `public/scene.json` 에 기록됩니다.
같은 이름 파일을 다시 드롭하면 `이름-2.glb` 처럼 새 파일로 추가됩니다. 수정본을 올릴 때는 **모델** 섹션에서 이전 모델을 **삭제**하고 새로 드롭한 뒤 저장하세요. 옛 GLB 파일은 그 뒤에 `public/models/` 에서 지워도 됩니다(모델 목록에 남아 있는 파일을 지우면 노란 안내가 뜹니다).

## 5. 25 MB 줄이기

1. **텍스처**: 2k 이하로 리사이즈. 디퓨즈 1장이면 충분한 재질에 노멀·러프니스 맵까지 넣지 않기.
2. **메쉬 밀도**: Export 옵션 Mesh → *Jagged & faster*, 또는 미리 `ReduceMesh`.
3. **불필요한 오브젝트**: 숨겨진/안 보이는 내부 부재 제거, 가구·식재 블록은 간단한 매스로.
4. **분할 내보내기**: 건물 본체·외부 공간을 GLB 두 개로 나눠 각각 드롭해도 됩니다(모델 목록에 각각 뜸).
5. Draco 는 쓰지 않습니다(위 참조).

## 6. 축 검증(처음 한 번)

1. Rhino 에서 원점에 **가로 6 × 세로 3 × 높이 4 m** 상자(X 방향으로 긴)를 만들어 `test.glb` 로 내보냅니다.
2. 웹에 드롭 → "Rhino 맥락 좌표 그대로".
3. 웹에서 상자가 (0,0) 위치에, 동서로 길고(X), 높이 4 m 로 서 있어야 합니다. 남북으로 길거나 누워 있으면 Export/Import 의 Y↔Z 옵션을 확인하세요.

`public/models/sample-box.glb` 가 정확히 이 상자입니다. 비교용으로 쓰세요.
