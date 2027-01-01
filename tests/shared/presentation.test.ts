import { describe, expect, test } from 'vitest';
import {
  BANNED_WORDS,
  LIMITS,
  emptyPresentation,
  hasEmoji,
  resolveView,
  validatePresentation,
  type PresentationFile,
  type PresentationStep,
} from '../../src/shared/presentation';

const view = { position: [10, 20, 30] as [number, number, number], target: [0, 0, 0] as [number, number, number] };
const step = (patch: Partial<PresentationStep> = {}): PresentationStep => ({ id: 's1', title: '대상지', body: '창덕궁 담장과 맞닿은 경사지.', view, ...patch });
const doc = (steps: PresentationStep[], title = '원서동 주택 수리'): PresentationFile => ({ version: 1, title, steps });
const bookmarks = [{ id: 'bm1', name: '남측 진입' }];

describe('validatePresentation', () => {
  test('정상 문서는 오류가 없다', () => {
    expect(validatePresentation(doc([step(), step({ id: 's2', bookmark: 'bm1', view: undefined })]), bookmarks)).toEqual([]);
  });

  test('객체가 아니거나 version 이 1 이 아니면 오류', () => {
    expect(validatePresentation(null)).toHaveLength(1);
    expect(validatePresentation({ version: 2, title: 'x', steps: [] })[0]).toContain('version');
  });

  test('장 수 한도(1~12)', () => {
    expect(validatePresentation(doc([]))[0]).toContain('1개 이상');
    const many = Array.from({ length: LIMITS.steps + 1 }, (_, i) => step({ id: `s${i}` }));
    expect(validatePresentation(doc(many))[0]).toContain(`${LIMITS.steps}개 이하`);
  });

  test('제목·본문 글자 수', () => {
    const long = '가'.repeat(LIMITS.title + 1);
    expect(validatePresentation(doc([step({ title: long })]))[0]).toBe(`1번째 장: 제목은 ${LIMITS.title}자 이하 (지금 ${LIMITS.title + 1}자)`);
    expect(validatePresentation(doc([step({ title: '' })]))[0]).toContain('제목이 비어');
    const body = '나'.repeat(LIMITS.body + 1);
    expect(validatePresentation(doc([step({ id: 's9', body })]))[0]).toBe(`1번째 장: 본문은 ${LIMITS.body}자 이하 (지금 ${LIMITS.body + 1}자)`);
  });

  test('view 또는 bookmark 가 있어야 하고, bookmark 는 scene 에 있어야 한다', () => {
    expect(validatePresentation(doc([step({ view: undefined })]))[0]).toContain('view 또는 bookmark');
    expect(validatePresentation(doc([step({ view: undefined, bookmark: 'nope' })]), bookmarks)[0]).toContain('북마크 "nope"');
    expect(validatePresentation(doc([step({ view: undefined, bookmark: '남측 진입' })]), bookmarks)).toEqual([]);
  });

  test('금지어와 이모지', () => {
    expect(validatePresentation(doc([step({ body: '혁신적인 공간' })]))[0]).toContain('금지어(혁신적)');
    expect(validatePresentation(doc([step({ title: '대상지 ✨' })]))[0]).toContain('이모지');
    expect(validatePresentation(doc([step()], '스마트 시티'))[0]).toContain('문서 제목');
    expect(BANNED_WORDS).toContain('다양한');
  });

  test('compare·sun 형식', () => {
    expect(validatePresentation(doc([step({ compare: 'x' as never })]))[0]).toContain('compare');
    expect(validatePresentation(doc([step({ sun: { date: '2027-6-1', hour: 14 } })]))[0]).toContain('sun.date');
    expect(validatePresentation(doc([step({ sun: { date: '2027-06-01', hour: 25 } })]))[0]).toContain('sun.hour');
    expect(validatePresentation(doc([step({ sun: { date: '2027-06-01', hour: 14 }, compare: 'before' })]))).toEqual([]);
  });

  test('id 중복', () => {
    expect(validatePresentation(doc([step(), step()]))[0]).toContain('id "s1"');
  });
});

describe('hasEmoji', () => {
  test('이모지는 잡고 기호(▶ ◀ ⟳ ×)는 통과', () => {
    expect(hasEmoji('좋아요 👍')).toBe(true);
    expect(hasEmoji('✅ 완료')).toBe(true);
    expect(hasEmoji('▶ 다음 ◀ ⟳ × ▾')).toBe(false);
  });
});

describe('resolveView', () => {
  test('view 가 있으면 그대로, bookmark 는 id 또는 이름으로 찾는다', () => {
    const bms = [{ id: 'bm1', name: '남측 진입', position: [1, 2, 3] as [number, number, number], target: [0, 0, 0] as [number, number, number] }];
    expect(resolveView(step(), bms)).toEqual(view);
    expect(resolveView(step({ view: undefined, bookmark: 'bm1' }), bms)).toEqual({ position: [1, 2, 3], target: [0, 0, 0] });
    expect(resolveView(step({ view: undefined, bookmark: '남측 진입' }), bms)).toEqual({ position: [1, 2, 3], target: [0, 0, 0] });
    expect(resolveView(step({ view: undefined, bookmark: 'zzz' }), bms)).toBeNull();
  });
});

describe('emptyPresentation', () => {
  test('version 1, 빈 steps', () => {
    expect(emptyPresentation()).toEqual({ version: 1, title: '', steps: [] });
  });
});
