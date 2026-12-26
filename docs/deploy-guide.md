# 배포: GitHub → Cloudflare Pages

목표: `git push` 할 때마다 `https://urban-studio-<이름>.pages.dev` 가 자동으로 갱신되게 만들기. 10분이면 됩니다. 비용 없음.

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

## 2. Cloudflare Pages 연결

1. https://dash.cloudflare.com 가입·로그인(무료).
2. 왼쪽 **Workers & Pages → Create → Pages → Connect to Git**.
3. GitHub 연결 승인 → 내 저장소 선택 → **Begin setup**.
4. 빌드 설정:

| 항목 | 값 |
|---|---|
| Project name | `urban-studio-<이름>` (URL 이 됨) |
| Production branch | `main` (또는 `master`, 저장소 기본 브랜치) |
| Framework preset | **Vite** (없으면 None) |
| Build command | `npm run build` |
| Build output directory | `dist` |
| **Environment variables** → Add | `NODE_VERSION` = `22` |

5. **Save and Deploy**. 2~3분 뒤 `https://urban-studio-<이름>.pages.dev` 가 열립니다.

> `NODE_VERSION=22` 를 빠뜨리면 오래된 Node 로 빌드해 실패합니다. 실패하면 **Settings → Environment variables** 에서 추가 후 **Deployments → Retry**.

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
| 빌드 로그에 `Node.js version` 관련 오류 | 환경변수 `NODE_VERSION=22` |
| 빌드는 됐는데 화면이 빈 페이지 | 브라우저 F12 Console 확인. 보통 `public/data/site.json` 이 커밋되지 않은 경우 |
| 배포에서 모델 섹션에 노란 "불러올 수 없습니다" 안내 | `public/models/*.glb` 가 커밋·푸시됐는지 (`git status`) |
| `File too large` | GLB 25 MB 초과 → docs/rhino-export.md §5 |
| GitHub Actions 빨간 X | `npm test` / `npm run typecheck` 를 로컬에서 돌려 같은 오류를 ChatGPT 에게 |

## 6. (선생님용) 템플릿 저장소 설정

원본 저장소 **Settings → General → Template repository** 체크. 학생은 **Use this template** 로 깨끗한 히스토리의 저장소를 만듭니다(포크보다 단순하고, 업스트림과 얽히지 않음).
