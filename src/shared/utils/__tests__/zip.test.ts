import { describe, expect, it } from 'vitest'

import { createZip, dataUrlToBytes } from '../zip'

const encoder = new TextEncoder()

async function zipBytes(
  entries: { name: string; data: Uint8Array }[]
): Promise<Uint8Array> {
  const blob = createZip(entries, new Date('2026-07-29T10:20:30Z'))
  return new Uint8Array(await blob.arrayBuffer())
}

function u32(bytes: Uint8Array, offset: number): number {
  return new DataView(bytes.buffer).getUint32(offset, true)
}

function u16(bytes: Uint8Array, offset: number): number {
  return new DataView(bytes.buffer).getUint16(offset, true)
}

describe('createZip', () => {
  it('writes a readable archive: signatures, entry count, directory offset', async () => {
    const bytes = await zipBytes([
      { name: 'a.txt', data: encoder.encode('hello') },
      { name: 'folder/b.txt', data: encoder.encode('world!') },
    ])

    expect(u32(bytes, 0)).toBe(0x04034b50) // first local header

    // The EOCD is the last 22 bytes when there is no archive comment, and its
    // offset field has to land exactly on a central-directory signature — the
    // one arithmetic mistake that makes an archive open nowhere.
    const eocd = bytes.length - 22
    expect(u32(bytes, eocd)).toBe(0x06054b50)
    expect(u16(bytes, eocd + 10)).toBe(2) // total entries
    const cdSize = u32(bytes, eocd + 12)
    const cdOffset = u32(bytes, eocd + 16)
    expect(u32(bytes, cdOffset)).toBe(0x02014b50)
    expect(cdOffset + cdSize).toBe(eocd)
  })

  it('stores payloads verbatim and stamps the real CRC-32', async () => {
    const bytes = await zipBytes([
      { name: 'a.txt', data: encoder.encode('hello') },
    ])

    expect(u16(bytes, 8)).toBe(0) // method: store
    expect(u32(bytes, 14)).toBe(0x3610a686) // crc32('hello')
    expect(u32(bytes, 18)).toBe(5) // compressed size == uncompressed
    expect(u32(bytes, 22)).toBe(5)

    const nameLength = u16(bytes, 26)
    const payload = bytes.slice(30 + nameLength, 30 + nameLength + 5)
    expect(new TextDecoder().decode(payload)).toBe('hello')
  })

  it('flags names as UTF-8 so Lao table names survive the round trip', async () => {
    const name = 'ໂຕະ-1.png'
    const bytes = await zipBytes([{ name, data: new Uint8Array([1, 2, 3]) }])

    expect(u16(bytes, 6) & 0x0800).toBe(0x0800)
    const nameLength = u16(bytes, 26)
    expect(nameLength).toBe(encoder.encode(name).length)
    expect(new TextDecoder().decode(bytes.slice(30, 30 + nameLength))).toBe(
      name
    )
  })

  it('produces a valid empty archive', async () => {
    const bytes = await zipBytes([])
    expect(bytes.length).toBe(22)
    expect(u32(bytes, 0)).toBe(0x06054b50)
    expect(u16(bytes, 8)).toBe(0)
  })
})

describe('dataUrlToBytes', () => {
  it('decodes a base64 data URL to its raw bytes', () => {
    const bytes = dataUrlToBytes('data:image/png;base64,aGVsbG8=')
    expect(new TextDecoder().decode(bytes)).toBe('hello')
  })
})
