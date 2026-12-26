import { describe, expect, test } from 'vitest';
import { parseArgs, mergeSplitPair } from '../../scripts/lib/cli-args';

describe('parseArgs', () => {
  test('--key value / --flag / 위치 인자', () => {
    const r = parseArgs(['folderA', '--center', '37.5,127.0', 'folderB', '--help']);
    expect(r.positional).toEqual(['folderA', 'folderB']);
    expect(r.options).toEqual({ center: '37.5,127.0', help: true });
  });
});

describe('mergeSplitPair', () => {
  test('구글 지도에서 복사한 "37.5625, 127.0375" 처럼 쉼표 뒤 공백으로 쪼개진 값을 다시 붙인다', () => {
    const r = parseArgs(['C:/site', '--center', '37.5625,', '127.0375', '--radius', '800']);
    mergeSplitPair(r, 'center');
    expect(r.options.center).toBe('37.5625,127.0375');
    expect(r.positional).toEqual(['C:/site']);
  });

  test('쪼개지지 않은 값은 그대로 둔다', () => {
    const r = parseArgs(['C:/site', '--center', '37.5625,127.0375']);
    mergeSplitPair(r, 'center');
    expect(r.options.center).toBe('37.5625,127.0375');
    expect(r.positional).toEqual(['C:/site']);
  });

  test('쉼표로 끝나지만 뒤에 숫자가 없으면 건드리지 않는다', () => {
    const r = parseArgs(['--center', '37.5625,', 'C:/site']);
    mergeSplitPair(r, 'center');
    expect(r.options.center).toBe('37.5625,');
    expect(r.positional).toEqual(['C:/site']);
  });
});
