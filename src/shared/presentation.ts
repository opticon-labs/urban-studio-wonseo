/**
 * 발표 데이터 계약 `public/presentation.json`. 검증 규칙의 원본.
 * 개발 서버 저장(POST /__dev/presentation)·`npm run check`·앱 로드가 모두 validatePresentation 을 쓴다.
 *
 * 원칙: 장 하나 = 화면에서 보이는 것 하나. 카메라(view)는 사람이 잡고, 글은 짧게.
 */
import type { Bookmark, Vec3 } from './types';

export interface PresentationView { position: Vec3; target: Vec3 }

export interface PresentationStep {
  id: string;
  /** 1~20자 */
  title: string;
  /** 0~120자. 화면에서 확인되는 사실 하나. */
  body: string;
  /** 카메라. view 또는 bookmark 중 하나 필수 */
  view?: PresentationView;
  /** scene.json 북마크의 id 또는 이름 */
  bookmark?: string;
  /** 전/후 비교 상태. 생략하면 그대로 둔다 */
  compare?: 'before' | 'after';
  /** 그림자·일조 플러그인 상태. 생략하면 그대로 둔다 */
  sun?: { date: string; hour: number };
}

export interface PresentationFile {
  version: 1;
  title: string;
  steps: PresentationStep[];
}

export const LIMITS = { steps: 12, title: 20, body: 120 } as const;

/** 빈 형용사·유행어. 화면에서 확인할 수 없는 말은 발표에서 뺀다. */
export const BANNED_WORDS = ['혁신적', '획기적', '스마트', '시너지', '최적의', '차별화', '미래지향', '다양한', '효율적인', '아름다운'];

/** 기본이 이모지 표시인 글자(👍 ✅ ⭐ ✨ …). 텍스트 기호(▶ ◀ ⟳ × ✓ ⚠ ★)는 통과. */
const EMOJI_RE = /\p{Emoji_Presentation}/u;

export function hasEmoji(s: string): boolean {
  return EMOJI_RE.test(s);
}

export function emptyPresentation(): PresentationFile {
  return { version: 1, title: '', steps: [] };
}

const isVec3 = (v: unknown): v is Vec3 => Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number' && Number.isFinite(n));
const isView = (v: unknown): v is PresentationView =>
  !!v && typeof v === 'object' && isVec3((v as PresentationView).position) && isVec3((v as PresentationView).target);

function textProblems(label: string, text: string): string[] {
  const out: string[] = [];
  const banned = BANNED_WORDS.find((w) => text.includes(w));
  if (banned) out.push(`${label}에 금지어(${banned})가 있습니다. 화면에서 확인되는 사실로 바꾸세요.`);
  if (hasEmoji(text)) out.push(`${label}에 이모지가 있습니다.`);
  return out;
}

/**
 * 문서 전체를 검사해 오류 문장 목록을 돌려준다. 빈 배열이면 통과.
 * bookmarks: scene.json 의 북마크. 빈 배열이면 "북마크가 없다"는 뜻이라 참조는 모두 오류, undefined 면 아직 몰라서 건너뛴다.
 */
export function validatePresentation(doc: unknown, bookmarks?: Pick<Bookmark, 'id' | 'name'>[]): string[] {
  if (!doc || typeof doc !== 'object') return ['presentation.json 이 객체가 아닙니다.'];
  const d = doc as Partial<PresentationFile>;
  if (d.version !== 1) return ['presentation.json 의 version 은 1 이어야 합니다.'];
  const errors: string[] = [];
  if (typeof d.title !== 'string') errors.push('title 은 문자열이어야 합니다.');
  else errors.push(...textProblems('문서 제목', d.title));
  if (!Array.isArray(d.steps)) return [...errors, 'steps 는 배열이어야 합니다.'];
  if (d.steps.length < 1) errors.push('장은 1개 이상이어야 합니다.');
  if (d.steps.length > LIMITS.steps) errors.push(`장은 ${LIMITS.steps}개 이하여야 합니다 (지금 ${d.steps.length}개). 핵심만 남기세요.`);

  const seen = new Set<string>();
  d.steps.forEach((s, i) => {
    const n = `${i + 1}번째 장`;
    if (!s || typeof s !== 'object') { errors.push(`${n}: 객체가 아닙니다.`); return; }
    if (typeof s.id !== 'string' || !s.id) errors.push(`${n}: id 가 없습니다.`);
    else if (seen.has(s.id)) errors.push(`${n}: id "${s.id}" 가 중복됩니다.`);
    else seen.add(s.id);

    const title = typeof s.title === 'string' ? s.title : '';
    if (!title.trim()) errors.push(`${n}: 제목이 비어 있습니다.`);
    else if (title.length > LIMITS.title) errors.push(`${n}: 제목은 ${LIMITS.title}자 이하 (지금 ${title.length}자)`);
    const body = typeof s.body === 'string' ? s.body : '';
    if (body.length > LIMITS.body) errors.push(`${n}: 본문은 ${LIMITS.body}자 이하 (지금 ${body.length}자)`);
    errors.push(...textProblems(`${n}: 제목`, title), ...textProblems(`${n}: 본문`, body));

    const hasView = s.view !== undefined;
    const hasBookmark = typeof s.bookmark === 'string' && s.bookmark.length > 0;
    if (!hasView && !hasBookmark) errors.push(`${n}: view 또는 bookmark 가 있어야 합니다. 카메라를 잡고 "현재 뷰로 장 추가"를 누르세요.`);
    if (hasView && !isView(s.view)) errors.push(`${n}: view 는 { position:[x,y,z], target:[x,y,z] } 여야 합니다.`);
    if (hasBookmark && bookmarks && !bookmarks.some((b) => b.id === s.bookmark || b.name === s.bookmark)) {
      errors.push(`${n}: 북마크 "${s.bookmark}" 가 scene.json 에 없습니다.`);
    }
    if (s.compare !== undefined && s.compare !== 'before' && s.compare !== 'after') errors.push(`${n}: compare 는 "before" 또는 "after" 여야 합니다.`);
    if (s.sun !== undefined) {
      if (!s.sun || typeof s.sun !== 'object' || !/^\d{4}-\d{2}-\d{2}$/.test(String(s.sun.date))) errors.push(`${n}: sun.date 는 YYYY-MM-DD 여야 합니다.`);
      if (!s.sun || typeof s.sun.hour !== 'number' || s.sun.hour < 0 || s.sun.hour > 24) errors.push(`${n}: sun.hour 는 0~24 여야 합니다.`);
    }
  });
  return errors;
}

/**
 * 구조가 깨진 문서(steps 가 배열이 아님, 장이 객체가 아님, view 형식 불량)를 앱이 렌더할 수 있는 모양으로 정제한다.
 * 규칙 위반(글자 수·금지어)은 고치지 않는다 — 그건 validatePresentation 의 몫.
 */
export function sanitizePresentation(doc: unknown): PresentationFile {
  if (!doc || typeof doc !== 'object') return emptyPresentation();
  const d = doc as Partial<PresentationFile>;
  const steps = Array.isArray(d.steps) ? d.steps : [];
  return {
    version: 1,
    title: typeof d.title === 'string' ? d.title : '',
    steps: steps
      .filter((s): s is PresentationStep => !!s && typeof s === 'object')
      .map((s, i) => ({
        id: typeof s.id === 'string' && s.id ? s.id : `step-${i + 1}`,
        title: typeof s.title === 'string' ? s.title : '',
        body: typeof s.body === 'string' ? s.body : '',
        ...(isView(s.view) ? { view: s.view } : {}),
        ...(typeof s.bookmark === 'string' && s.bookmark ? { bookmark: s.bookmark } : {}),
        ...(s.compare === 'before' || s.compare === 'after' ? { compare: s.compare } : {}),
        ...(s.sun && typeof s.sun === 'object' && typeof s.sun.hour === 'number' && typeof s.sun.date === 'string' ? { sun: { date: s.sun.date, hour: s.sun.hour } } : {}),
      })),
  };
}

/** 장의 카메라 뷰. view 가 없으면 북마크(id 또는 이름)에서 찾고, 없으면 null. */
export function resolveView(step: PresentationStep, bookmarks: Bookmark[]): PresentationView | null {
  if (step.view) return step.view;
  if (!step.bookmark) return null;
  const b = bookmarks.find((x) => x.id === step.bookmark) ?? bookmarks.find((x) => x.name === step.bookmark);
  return b ? { position: b.position, target: b.target } : null;
}
