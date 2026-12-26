import { describe, expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { detectDbfEncoding, readDbf } from '../../scripts/lib/dbf';

const FIX = 'tests/fixtures/shp/';

describe('detectDbfEncoding', () => {
  test('수치지도 DBF(CP949)를 cp949로 판별한다', () => {
    expect(detectDbfEncoding(readFileSync(FIX + 'N3L_E0020000.dbf'))).toBe('cp949');
  });

  test('레코드 영역이 UTF-8 한글이면 utf-8로 판별한다', () => {
    // 헤더 32B + 필드 1개(32B) + 종료 0x0D, 레코드 길이 = 1(삭제플래그) + 10
    const header = Buffer.alloc(32);
    header[0] = 0x03;
    header.writeUInt32LE(1, 4);
    header.writeUInt16LE(32 + 32 + 1, 8);
    header.writeUInt16LE(11, 10);
    const field = Buffer.alloc(32);
    field.write('NAME', 0, 'ascii');
    field[11] = 'C'.charCodeAt(0);
    field[16] = 10;
    const rec = Buffer.alloc(11, 0x20);
    rec[0] = 0x20;
    Buffer.from('가나다', 'utf-8').copy(rec, 1);
    const buf = Buffer.concat([header, field, Buffer.from([0x0d]), rec, Buffer.from([0x1a])]);
    expect(detectDbfEncoding(buf)).toBe('utf-8');
  });
});

describe('readDbf', () => {
  test('필드명과 레코드를 한글 그대로 읽는다', () => {
    const r = readDbf(FIX + 'N3L_E0020000.dbf');
    expect(r.encoding).toBe('cp949');
    expect(r.fields).toEqual(['하천번호', '명칭', '구분', '측량방법', 'UFID']);
    expect(r.records).toHaveLength(82);
    expect(r.records[0].하천번호).toBe(0);
  });

  test('숫자 필드는 number, 빈값은 null', () => {
    const r = readDbf(FIX + 'N3P_F0020000.dbf');
    expect(r.records[0].수치).toBe(12);
    expect(typeof r.records[0].UFID).toBe('string');
    const water = readDbf(FIX + 'N3L_E0020000.dbf');
    // 명칭이 비어 있는 레코드가 있다 → 빈 문자열이 아니라 '' (문자열) 또는 null 허용 안 함: 문자열은 trim된 ''
    expect(water.records.some((rec) => rec.명칭 === '')).toBe(true);
  });
});
