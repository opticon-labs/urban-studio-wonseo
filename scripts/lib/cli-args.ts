/** 아주 작은 인자 파서: `--key value` / `--flag` / 위치 인자. */
export interface ParsedArgs {
  positional: string[];
  options: Record<string, string | true>;
}

export function parseArgs(argv: string[]): ParsedArgs {
  const positional: string[] = [];
  const options: Record<string, string | true> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) { options[key] = next; i++; }
      else options[key] = true;
    } else positional.push(a);
  }
  return { positional, options };
}

/**
 * `--center 37.5625, 127.0375` 처럼(구글 지도 복사값) 쉼표 뒤 공백 때문에 둘로 쪼개진 값을 다시 붙인다.
 * options[key] 가 쉼표로 끝나고 위치 인자 중 숫자가 있으면 그것을 이어 붙이고 위치 인자에서 뺀다.
 */
export function mergeSplitPair(parsed: ParsedArgs, key: string): void {
  const v = parsed.options[key];
  if (typeof v !== 'string' || !v.endsWith(',')) return;
  const i = parsed.positional.findIndex((p) => /^-?\d+(\.\d+)?$/.test(p));
  if (i < 0) return;
  parsed.options[key] = v + parsed.positional[i];
  parsed.positional.splice(i, 1);
}

export function optString(o: ParsedArgs['options'], key: string): string | undefined {
  const v = o[key];
  return typeof v === 'string' ? v : undefined;
}

export function optNumber(o: ParsedArgs['options'], key: string): number | undefined {
  const v = optString(o, key);
  if (v === undefined) return undefined;
  const n = Number(v);
  if (!Number.isFinite(n)) throw new Error(`--${key} 값은 숫자여야 합니다: "${v}"`);
  return n;
}
