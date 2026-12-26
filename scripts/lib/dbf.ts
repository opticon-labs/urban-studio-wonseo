/**
 * dBASE III(.dbf) 파서. 수치지도 속성 테이블 전용.
 * .cpg는 신뢰하지 않고 레코드 바이트가 UTF-8로 유효한지로 인코딩을 판별한다.
 */
import { readFileSync } from 'node:fs';
import iconv from 'iconv-lite';

export type DbfEncoding = 'utf-8' | 'cp949';
export type DbfValue = string | number | null;
export type DbfRecord = Record<string, DbfValue>;

interface FieldDesc {
  name: string;
  type: string; // C, N, F, D, L ...
  length: number;
}

interface Header {
  recordCount: number;
  headerLength: number;
  recordLength: number;
}

function readHeader(buf: Buffer): Header {
  return {
    recordCount: buf.readUInt32LE(4),
    headerLength: buf.readUInt16LE(8),
    recordLength: buf.readUInt16LE(10),
  };
}

function readFieldDescs(buf: Buffer, header: Header, encoding: DbfEncoding): FieldDesc[] {
  const fields: FieldDesc[] = [];
  for (let off = 32; off < header.headerLength - 1; off += 32) {
    if (buf[off] === 0x0d) break;
    const raw = buf.subarray(off, off + 11);
    const end = raw.indexOf(0);
    const nameBytes = end >= 0 ? raw.subarray(0, end) : raw;
    fields.push({
      name: iconv.decode(nameBytes, encoding),
      type: String.fromCharCode(buf[off + 11]),
      length: buf[off + 16],
    });
  }
  return fields;
}

/** 필드명 + 레코드 영역이 모두 UTF-8로 유효하면 utf-8, 아니면 cp949. (ASCII뿐이면 둘 다 같다) */
export function detectDbfEncoding(buf: Buffer): DbfEncoding {
  const h = readHeader(buf);
  const names = Buffer.concat(
    Array.from({ length: Math.max(0, Math.floor((h.headerLength - 33) / 32)) }, (_, i) => {
      const raw = buf.subarray(32 + i * 32, 32 + i * 32 + 11);
      const end = raw.indexOf(0);
      return end >= 0 ? raw.subarray(0, end) : raw;
    }),
  );
  const body = buf.subarray(h.headerLength, h.headerLength + h.recordCount * h.recordLength);
  try {
    const dec = new TextDecoder('utf-8', { fatal: true });
    dec.decode(names);
    dec.decode(body);
    return 'utf-8';
  } catch {
    return 'cp949';
  }
}

function parseValue(bytes: Buffer, field: FieldDesc, encoding: DbfEncoding): DbfValue {
  const text = iconv.decode(bytes, encoding).trim();
  if (field.type === 'N' || field.type === 'F') {
    if (text === '') return null;
    const n = Number(text);
    return Number.isFinite(n) ? n : null;
  }
  return text;
}

export function parseDbf(buf: Buffer): { fields: string[]; records: DbfRecord[]; encoding: DbfEncoding } {
  const header = readHeader(buf);
  const encoding = detectDbfEncoding(buf);
  const descs = readFieldDescs(buf, header, encoding);
  const records: DbfRecord[] = [];
  let off = header.headerLength;
  for (let i = 0; i < header.recordCount; i++, off += header.recordLength) {
    if (off + header.recordLength > buf.length) break;
    const deleted = buf[off] === 0x2a; // '*'
    if (deleted) continue;
    const rec: DbfRecord = {};
    let p = off + 1;
    for (const f of descs) {
      rec[f.name] = parseValue(buf.subarray(p, p + f.length), f, encoding);
      p += f.length;
    }
    records.push(rec);
  }
  return { fields: descs.map((d) => d.name), records, encoding };
}

export function readDbf(path: string) {
  return parseDbf(readFileSync(path));
}
