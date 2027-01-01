# Urban Studio Starter

> **이 저장소는 선생님 시연용입니다** (대상지: 서울 종로구 원서동 135-99). 수업 2회차 "에이전트에게 첫 요청"의 결과물인 `src/plugins/catchment`(반경 분석)와 시연용 파빌리온 `public/models/wonseo-pavilion.glb`가 들어 있습니다.
> 학생은 이 저장소가 아니라 템플릿 **https://github.com/opticon-labs/urban-studio-starter** 에서 *Use this template* 로 시작하세요.

국토지리정보원 **수치지도(SHP)** 를 읽어 실제 지형·건물·도로가 서 있는 3D 도시를 웹에 띄우고,
그 위에 **Rhino로 만든 내 공공시설물(GLB)** 을 올려 보고, 그림자·전/후 비교·카메라 투어로 보여 주고, **그 페이지 자체로 발표**(`?present`)하는 수업용 스타터입니다.

- 코드를 몰라도 됩니다. 아래 순서대로 명령어를 따라 치고, 막히면 각 단계의 **"ChatGPT에 이렇게 물어보세요"** 를 그대로 붙여 넣으세요.
- 기능을 더하고 싶으면 ChatGPT/Codex에게 시키세요. 이 저장소에는 AI가 읽는 설명서([AGENTS.md](AGENTS.md))가 들어 있어 AI가 구조를 바로 이해합니다.

> 2주 일정 기준: 1주차에 ①~⑧까지 끝내고, 2주차는 ⑨ 플러그인, ⑩ 발표 모드, ⑪ 배포에 씁니다. AI에게 시킬 때 쓰는 요청문은 **[docs/prompts.md](docs/prompts.md)** 에 있습니다.

---

## ① 준비물 설치 (30분)

| 프로그램 | 왜 필요한가 | 받는 곳 |
|---|---|---|
| **Node.js 22 LTS** | 변환기·개발 서버 실행 | https://nodejs.org (LTS 버튼) |
| **Git** | 저장소 받기·올리기 | https://git-scm.com |
| **VS Code** | 파일 열어 보기, 터미널 | https://code.visualstudio.com |
| **GitHub 계정** | 내 저장소·배포 | https://github.com |
| **Rhino 8** | 모델링·GLB 내보내기 | 이미 있음 |
| **ChatGPT(Codex)** | 코드 수정을 대신 시킬 비서 | 수업에서 제공 |

설치 확인 (VS Code에서 `Ctrl+`` ` 로 터미널을 열고):

```bash
node -v    # v22.x.x 이상이면 OK
git --version
```

> **ChatGPT에 이렇게 물어보세요**
> "Windows(또는 Mac)에서 Node.js 22 LTS와 Git을 설치하는 방법을 단계별로 알려줘. 설치 후 터미널에서 확인하는 명령도."

---

## ② 템플릿으로 내 저장소 만들기 (5분)

1. 이 저장소 페이지 오른쪽 위 **Use this template → Create a new repository**.
2. Repository name: `urban-studio-<내이름>` , **Public** 선택 → Create.
3. 내 컴퓨터로 받기 (터미널):

```bash
git clone https://github.com/<내아이디>/urban-studio-<내이름>.git
cd urban-studio-<내이름>
code .     # VS Code 로 열기
```

> **ChatGPT에 이렇게 물어보세요**
> "GitHub 템플릿 저장소에서 'Use this template'으로 내 저장소를 만들고 git clone 하는 방법을 알려줘."

---

## ③ 패키지 설치 (5분)

```bash
npm install
npm run dev
```

브라우저에서 http://localhost:5173 을 열면 **샘플 대상지(서울 왕십리 일대)** 가 뜹니다.
마우스 왼쪽 드래그 = 회전, 오른쪽 드래그 = 이동, 휠 = 확대. `Ctrl+C` 로 서버를 끕니다.

> **ChatGPT에 이렇게 물어보세요**
> "`npm install` 중 이런 오류가 났어: (오류 메시지 붙여넣기). Node 22, Windows야. 어떻게 해결해?"

---

## ④ 내 대상지 수치지도 받기 (20분)

국토지리정보원 **국토정보플랫폼**에서 대상지가 포함된 수치지도 v2(1:5,000) 도엽을 받습니다.
자세한 방법: **[docs/data-guide.md](docs/data-guide.md)**

받은 zip을 풀면 `(B010)수치지도_37705072_2025_...` 같은 폴더 안에 `N3A_B0010000.shp` 같은 파일들이 있습니다.
이 폴더를 프로젝트 밖 아무 곳에 두세요(예: `C:\site\` 또는 `~/site/`).

---

## ⑤ 변환: SHP → 웹 데이터 (5분)

대상지 중심의 **위도, 경도**를 구글 지도에서 우클릭해 복사한 뒤:

```bash
npm run import -- "C:\site\(B010)수치지도_37705072_2025_00000618928280" --center "37.5625, 127.0375" --radius 800
```

- `--center` 는 **위도, 경도 순서**입니다(구글 지도에서 복사한 그대로). 공백이 있어도 따옴표로 감싸면 됩니다. 순서를 바꾸면 "데이터 범위 밖" 오류가 납니다.

- 여러 도엽에 걸치면 폴더를 띄어쓰기로 여러 개 적으면 됩니다.
- `--radius` 는 중심에서 몇 m 까지 가져올지(기본 전체). 800~1000 m 가 적당합니다.
- 결과는 `public/data/` 에 들어가며, 끝에 `buildings: 2411개` 같은 요약이 나옵니다.
- 필지(연속지적도)가 있으면 `--extra <필지폴더>` 를 덧붙입니다.

다시 `npm run dev` 를 열면 내 대상지가 보입니다.

> **ChatGPT에 이렇게 물어보세요**
> "`npm run import` 를 실행했더니 '(오류 메시지)' 라고 나와. 수치지도 폴더 구조는 이래: (폴더 안 파일 목록 붙여넣기). 뭐가 문제야?"

---

## ⑥ 웹에서 대상지 둘러보기

- **건물 클릭** → 오른쪽에 명칭·용도·층수가 나오고, **이 건물 철거** 버튼으로 없앨 수 있습니다(철거한 건물 목록에서 되돌리기 가능).
- **레이어** 섹션에서 도로·하천·필지·등고선을 켜고 끕니다.
- **그림자·일조** 섹션에서 날짜·시각을 바꾸면 태양이 움직입니다.

---

## ⑦ Rhino로 맥락 내보내기 → 설계 (Rhino 작업)

```bash
npm run export-rhino
```

`public/data/context.obj` 가 생깁니다. Rhino에서 **File > Import** 로 열면 지형·건물·도로선이 m 단위로 들어옵니다.
그 위에 시설물을 모델링하고 **GLB로 내보내는 방법**: **[docs/rhino-export.md](docs/rhino-export.md)**

핵심 3가지: 단위 **m**, 모델만 선택해서 내보내기, 재질은 **PBR**. 파일은 **25 MB 이하**.

---

## ⑧ GLB 올리기 · 배치 · 저장

1. `npm run dev` 가 켜진 브라우저 화면에 **GLB 파일을 드래그 앤 드롭**합니다.
2. 대화상자에서 **"Rhino 맥락 좌표 그대로"**(context.obj 위에서 모델링한 경우, 기본) 또는 **"카메라 앞 지면에 놓기"**(모델 바닥 중심을 원점으로 모델링한 경우) 를 고릅니다.
3. 모델을 클릭해 선택하면 화살표 기즈모가 나옵니다. 단축키 `W` 이동 / `E` 회전 / `R` 크기, `Delete` 삭제, `Esc` 선택 해제.
4. **모델** 섹션의 **지면에 놓기** 로 바닥을 지형에 맞춥니다.
5. 오른쪽 위 **저장** (또는 `Ctrl+S`). 저장 내용은 `public/scene.json` 에, GLB는 `public/models/` 에 들어갑니다.

> 저장은 **내 컴퓨터의 개발 서버에서만** 됩니다. 배포된 페이지는 보기 전용입니다. 그래서 git 으로 올리면 배포에도 반영됩니다.

> **ChatGPT에 이렇게 물어보세요**
> "GLB를 드롭했는데 모델이 안 보여/너무 커/뒤집혀 있어. Rhino에서 어떤 옵션으로 내보내야 해? (docs/rhino-export.md 내용 붙여넣기)"

---

## ⑨ 플러그인: 기능 더하기 (2주차)

기본 플러그인 4개가 들어 있습니다. **그림자·일조**, **전/후 비교**(단축키 `B`), **카메라 투어·스크린샷**(←/→ 로 이동), **발표**(⑩).
원하는 시뮬레이션이나 표현을 더하려면 `src/plugins/<이름>/index.tsx` 파일 하나만 만들면 자동으로 사이드바에 나타납니다.
방법과 예시: **[docs/plugin-guide.md](docs/plugin-guide.md)**

> **ChatGPT(Codex)에 이렇게 시키세요** (저장소 폴더를 열어 준 상태에서)
> "AGENTS.md 와 docs/plugin-guide.md 를 읽고, `src/plugins/_example` 을 참고해서 **'시설물 반경 300 m 안의 건물 수를 세어 패널에 보여주는'** 플러그인을 `src/plugins/catchment` 에 만들어줘. 끝나면 `npm run check` 결과를 보여줘."
> 요청문의 빈칸 틀은 **[docs/prompts.md](docs/prompts.md)** 의 카드 ①.

---

## ⑩ 발표 모드: 페이지가 곧 발표자료

발표자료를 따로 만들지 않습니다. 내 페이지 주소 뒤에 `?present` 를 붙이면 헤더·사이드바가 사라지고 **장(step)** 이 넘어갑니다. 장마다 카메라·전/후·시각이 저장됩니다.

1. `npm run dev` 화면에서 카메라를 잡고, 전/후·시각을 맞춘 뒤 **발표** 섹션의 **현재 뷰로 장 추가**.
2. 제목(20자)과 본문(120자)을 씁니다. **장 하나 = 화면에서 보이는 사실 하나**(숫자·전/후·그림자).
3. **저장** → `public/presentation.json`. 규칙에 어긋나면(금지어·이모지·글자 수) 저장되지 않고 이유가 보입니다.
4. **발표 시작**(또는 주소에 `?present`). `←/→` 넘기기, 숫자 키 점프, `B` 전/후, `Esc` 종료.

순서 틀과 규칙: **[docs/presentation-guide.md](docs/presentation-guide.md)**. 글을 다듬는 건 AI에게 시켜도 되지만(카드 ②), 카메라는 직접 잡으세요.

---

## ⑪ 배포: 내 URL 만들기

```bash
git add -A
git commit -m "내 대상지와 모델"
git push
```

GitHub에 올라가면 **Cloudflare(Workers & Pages)** 에 저장소를 연결합니다. 설정값은 단 세 개: 프로젝트 이름(저장소 이름과 같게, `wrangler.jsonc` 의 `name` 도 같게), 빌드 `npm run build`, 배포 `npx wrangler deploy`(기본값).
자세한 순서: **[docs/deploy-guide.md](docs/deploy-guide.md)**

이후에는 `git push` 할 때마다 자동으로 다시 배포됩니다. 발표는 그 URL 뒤에 `?present` 를 붙여 열면 됩니다.

---

## ⑫ 막혔을 때

| 증상 | 확인할 것 |
|---|---|
| `npm run dev` 가 안 켜짐 | `node -v` 가 22 이상인지. `node_modules` 지우고 `npm install` 다시 |
| 화면이 하얗기만 함 | 브라우저 `F12` → Console 탭의 빨간 글씨를 ChatGPT에 붙여넣기 |
| 건물이 없음 / 지형이 평평함 | `public/data/site.json` 의 `counts`, `warnings` 확인. 도엽 폴더 안에 `N3A_B001*`, `N3L_F001*` 파일이 있는지 |
| `.prj 파일이 없습니다` | 수치지도 zip 안의 `.prj` 를 `.shp` 와 같은 폴더에 두기 |
| GLB 가 안 올라감 | 25 MB 초과? 텍스처 줄이기(rhino-export.md) |
| 모델이 땅속에 있음 | 모델 섹션 → **지면에 놓기** |
| 모델 섹션에 노란 "불러올 수 없습니다" 안내 | GLB 파일을 지웠거나 이름을 바꿈. 모델을 삭제하고 다시 드롭하거나 파일을 `public/models/` 에 되돌리기 |
| 원점 위도·경도가 이상함(바다 등) | `--center` 순서가 경도,위도로 바뀌지 않았는지 |
| 배포 페이지에서 저장이 안 됨 | 정상입니다. 로컬에서 저장 → `git push` |
| Cloudflare 빌드 실패 / "활성화된 URL 없음" | `wrangler.jsonc` 의 `name` 이 Cloudflare 프로젝트 이름과 같은지, 로컬에서 `npm run build` 가 되는지 |

검사 명령 (ChatGPT가 고친 뒤 꼭 돌려 보세요):

```bash
npm run check       # 타입 검사 + 자동 테스트 + 슬롭·배포 규칙 검사 (이 한 줄이면 됩니다)
npm run build       # 배포 빌드
```

`npm run check` 가 빨간 줄을 내면 그 줄을 그대로 ChatGPT에 붙여 넣으세요. 규칙(임의 색·그라디언트·이모지·외부 URL·25 MB·발표 글자 수)은 [AGENTS.md](AGENTS.md) §6 에 있습니다.

> **ChatGPT에 이렇게 물어보세요**
> "이 저장소(AGENTS.md 첨부)에서 `npm run build` 가 다음 오류로 실패해: (오류). 원인과 고치는 방법을 알려주고, 고친 뒤 `npm run check`도 통과하는지 확인해줘."

---

## 폴더 한눈에

```
public/data/      변환된 대상지 (site.json, buildings.json, terrain.bin …)
public/models/    내 GLB
public/scene.json 배치·철거·북마크·플러그인 상태 (저장 버튼이 쓰는 파일)
public/presentation.json 발표 장 (발표 섹션의 저장 버튼이 쓰는 파일)
src/plugins/      ← 여기만 만지면 됩니다
src/core/         3D 씬·편집기 (가능하면 건드리지 않기)
scripts/          변환기(import-site), Rhino 내보내기(export-rhino)
docs/             가이드
```

라이선스: MIT. 샘플 데이터 출처: 국토지리정보원 수치지도 v2 (도엽 37705072).
