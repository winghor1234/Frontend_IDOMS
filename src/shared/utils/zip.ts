/**
 * Minimal ZIP writer — STORE (no compression), no dependency.
 *
 * Written by hand rather than pulling in a zip library for the same reason the
 * purchase-order and QR-card documents print through the browser instead of a
 * PDF library: the only thing we ever put in an archive here is a handful of
 * PNGs and a CSV, and PNG is already DEFLATE'd — compressing it again buys
 * nothing but a dependency. STORE keeps this file to one table and three
 * record layouts.
 *
 * Spec: APPNOTE.TXT 4.3 (local file header, central directory, EOCD). No
 * Zip64, so the archive must stay under 4 GB and 65 535 entries — a table
 * export is a few hundred KB.
 */

const LOCAL_SIG = 0x04034b50
const CENTRAL_SIG = 0x02014b50
const EOCD_SIG = 0x06054b50
/** Bit 11 — filenames are UTF-8. Lao table names are the whole reason. */
const FLAG_UTF8 = 0x0800
const VERSION = 20

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let i = 0; i < 256; i++) {
    let c = i
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[i] = c >>> 0
  }
  return table
})()

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

/** MS-DOS date/time — 2-second resolution, epoch 1980. Pre-1980 clamps to it. */
function dosDateTime(date: Date): { time: number; date: number } {
  const year = Math.max(date.getFullYear(), 1980)
  return {
    time:
      (date.getHours() << 11) |
      (date.getMinutes() << 5) |
      (date.getSeconds() >> 1),
    date: ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
  }
}

export interface ZipEntry {
  /** Path inside the archive. Forward slashes only. */
  name: string
  data: Uint8Array
}

/** Little-endian cursor writer over one pre-sized buffer. */
class Writer {
  private readonly view: DataView
  private offset = 0

  // Pinned to an ArrayBuffer (not the generic ArrayBufferLike) so the finished
  // buffer is accepted as a BlobPart without a cast.
  constructor(readonly bytes: Uint8Array<ArrayBuffer>) {
    this.view = new DataView(bytes.buffer)
  }

  u16(v: number) {
    this.view.setUint16(this.offset, v, true)
    this.offset += 2
  }

  u32(v: number) {
    this.view.setUint32(this.offset, v >>> 0, true)
    this.offset += 4
  }

  raw(v: Uint8Array) {
    this.bytes.set(v, this.offset)
    this.offset += v.length
  }

  get at() {
    return this.offset
  }
}

export function createZip(entries: ZipEntry[], date = new Date()): Blob {
  const encoder = new TextEncoder()
  const stamp = dosDateTime(date)

  const prepared = entries.map((entry) => ({
    name: encoder.encode(entry.name),
    data: entry.data,
    crc: crc32(entry.data),
  }))

  const localSize = prepared.reduce(
    (sum, e) => sum + 30 + e.name.length + e.data.length,
    0
  )
  const centralSize = prepared.reduce((sum, e) => sum + 46 + e.name.length, 0)
  const writer = new Writer(new Uint8Array(localSize + centralSize + 22))

  const offsets: number[] = []
  for (const entry of prepared) {
    offsets.push(writer.at)
    writer.u32(LOCAL_SIG)
    writer.u16(VERSION)
    writer.u16(FLAG_UTF8)
    writer.u16(0) // method: store
    writer.u16(stamp.time)
    writer.u16(stamp.date)
    writer.u32(entry.crc)
    writer.u32(entry.data.length) // compressed == uncompressed under STORE
    writer.u32(entry.data.length)
    writer.u16(entry.name.length)
    writer.u16(0) // extra field length
    writer.raw(entry.name)
    writer.raw(entry.data)
  }

  const centralStart = writer.at
  for (const [i, entry] of prepared.entries()) {
    writer.u32(CENTRAL_SIG)
    writer.u16(VERSION) // version made by
    writer.u16(VERSION) // version needed
    writer.u16(FLAG_UTF8)
    writer.u16(0)
    writer.u16(stamp.time)
    writer.u16(stamp.date)
    writer.u32(entry.crc)
    writer.u32(entry.data.length)
    writer.u32(entry.data.length)
    writer.u16(entry.name.length)
    writer.u16(0) // extra
    writer.u16(0) // comment
    writer.u16(0) // disk number start
    writer.u16(0) // internal attributes
    writer.u32(0) // external attributes
    writer.u32(offsets[i])
    writer.raw(entry.name)
  }

  const centralEnd = writer.at
  writer.u32(EOCD_SIG)
  writer.u16(0) // this disk
  writer.u16(0) // disk with central directory
  writer.u16(prepared.length)
  writer.u16(prepared.length)
  writer.u32(centralEnd - centralStart)
  writer.u32(centralStart)
  writer.u16(0) // comment length

  return new Blob([writer.bytes], { type: 'application/zip' })
}

/** Decodes a `data:...;base64,...` URL to raw bytes. */
export function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1)
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}
