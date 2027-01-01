# 배포: GitHub → Cloudflare

목표: `git push` 할 때마다 `https://urban-studio-<이름>.<계정>.workers.dev` 가 자동으로 갱신되게 만들기. 10분이면 됩니다. 비용 없음.

> 2027-01 기준 Cloudflare 대시보드는 Pages 와 Workers 가 **Workers & Pages** 한 탭으로 합쳐져 있고, Git 저장소를 연결하면 **Workers** 프로젝트가 만들어집니다. 그래서 저장소 루트에 `wrangler.jsonc`(빌드 결과 `dist` 를 그대로 서빙하라는 설정)가 들어 있습니다. 이 파일이 없으면 빌드는 성공해도 "활성화된 URL 없음" 으로 남습니다.

## 1. GitHub 에 올리기

템플릿으로 만든 내 저장소(README ②)에 작업물을 올립니다.

```bash
git add -A
git commit -m "대상지 변환·모델 배치"
git push
```

- `public/data/`, `public/models/`, `public/scene.json` 이 모두 커밋되어야 배포에 보입니다(`git status` 로 빠진 것 확인).
- `context.obj` 는 `.gitignore` 되어 올라가지 않습니다(정상).
- 파일 하나가 25 MB 를 넘으면 Cloudflare 가 거부합니다. GitHub 도 100 MB 가 한계입니다.

GitHub 저장소 **Actions** 탭에 초록 체크가 뜨면 테스트·빌드가 Windows/Mac 양쪽에서 통과한 것입니다. 빨간 X 면 클릭해서 로그를 ChatGPT 에 붙여넣으세요.

## 2. Cloudflare 연결 (한 번만)

1. https://dash.cloudflare.com 가입·로그인(무료). GitHub 와 같은 메일이면 연결이 쉽습니다.
2. 왼쪽 **컴퓨트 → Workers & Pages** → **만들기(Create)** → **Git 저장소 가져오기(Import a repository)**.
3. GitHub 연결 승인 → 내 저장소 선택.
4. 설정:

| 항목 | 값 |
|---|---|
| 프로젝트(Worker) 이름 | 저장소 이름과 같게, 예 `urban-studio-<이름>` (주소가 됨) |
| 프로덕션 분기 | `main` (저장소 기본 브랜치) |
| 빌드 명령 | `npm run build` |
| 배포 명령 | `npx wrangler deploy` (기본값 그대로) |
| 루트 디렉터리 | `/` |

   환경변수는 필요 없습니다.
5. 저장소의 **`wrangler.jsonc` 에서 `name` 을 4번의 프로젝트 이름과 같게** 고치고 커밋·푸시합니다. Cloudflare 는 이 `name` 으로 어느 Worker 에 배포할지 정하므로, 다르면 엉뚱한 곳에 배포되거나 실패합니다.
6. 1~2분 뒤 프로젝트의 **도메인** 탭에 `https://urban-studio-<이름>.<계정>.workers.dev` 가 뜹니다. "활성화된 URL 없음" 이면 5번을 다시 확인하세요.

> 빌드 로그는 프로젝트의 **빌드** 탭(또는 GitHub 커밋 옆의 체크 표시)에서 봅니다. 빨간 X 면 로그를 ChatGPT 에 붙여넣으세요.

## 3. 이후 작업 흐름

```
Rhino 수정 → GLB 재내보내기 → npm run dev 에서 드롭·배치·저장 → git add/commit/push → 자동 배포
```

- 배포 페이지는 **읽기 전용**입니다(오른쪽 위 "읽기 전용" 표시). 저장·업로드는 항상 로컬 `npm run dev` 에서.
- 배포 전 로컬에서 `npm run build && npm run preview` 로 http://localhost:4173 을 열어 확인하면 안전합니다.
- 발표 때는 배포 URL 을 열고, **카메라 투어** 북마크를 ←/→ 로 넘기며 설명하세요. 인터넷이 불안하면 `npm run preview` 로 로컬에서 해도 같은 화면입니다.

## 4. 공유

- 서로의 작업은 **GitHub 저장소 링크 + 배포 URL** 두 개로 공유합니다.
- 다른 학생의 플러그인을 가져오려면 그 저장소의 `src/plugins/<id>` 폴더를 내 저장소 같은 위치에 복사하면 됩니다(의존성이 추가된 경우 `package.json` 도 비교).

## 5. 문제 해결

| 증상 | 조치 |
|---|---|
| 빌드는 성공했는데 "활성화된 URL 없음" | `wrangler.jsonc` 의 `name` 이 Cloudflare 프로젝트 이름과 같은지, 파일이 커밋·푸시됐는지 |
| 빌드 로그에 `Node.js version` 관련 오류 | 프로젝트 **설정 → 변수 및 비밀** 에 `NODE_VERSION` = `22` 추가 후 다시 배포 |
| 빌드는 됐는데 화면이 빈 페이지 | 브라우저 F12 Console 확인. 보통 `public/data/site.json` 이 커밋되지 않은 경우 |
| 배포에서 모델 섹션에 노란 "불러올 수 없습니다" 안내 | `public/models/*.glb` 가 커밋·푸시됐는지 (`git status`) |
| `File too large` | GLB 25 MB 초과 → docs/rhino-export.md §5 |
| GitHub Actions 빨간 X | `npm run check` 를 로컬에서 돌려 같은 오류를 ChatGPT 에게 |

## 6. (선생님용) 템플릿 저장소 설정

원본 저장소 **Settings → General → Template repository** 체크. 학생은 **Use this template** 로 깨끗한 히스토리의 저장소를 만듭니다(포크보다 단순하고, 업스트림과 얽히지 않음).
