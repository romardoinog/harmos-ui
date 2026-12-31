const CRC_POLYNOMIAL = 0xedb88320;

const LOCAL_HEADER_SIZE = 30;
const CENTRAL_HEADER_SIZE = 46;
const END_SIZE = 22;

/** 1 January 1980, the first day that a zip can store. */
const DATE = 0x21;
const VERSION = 20;
const UTF8_NAMES = 0x0800;

const CRC_TABLE = createCrcTable();

function createCrcTable() {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index++) {
    let value = index;
    for (let bit = 0; bit < 8; bit++) {
      const shifted = value >>> 1;
      value = value & 1 ? shifted ^ CRC_POLYNOMIAL : shifted;
    }
    table[index] = value;
  }
  return table;
}

function getChecksum(bytes: Uint8Array) {
  let value = 0xffffffff;
  for (let i = 0, len = bytes.length; i < len; i++) {
    const index = (value ^ (bytes[i] ?? 0)) & 0xff;
    value = (value >>> 8) ^ (CRC_TABLE[index] ?? 0);
  }
  return (value ^ 0xffffffff) >>> 0;
}

/** Writes the fields that both headers of a file share, from the version to the name length. */
function writeSharedFields(
  view: DataView,
  offset: number,
  file: { checksum: number; size: number; nameLength: number },
) {
  view.setUint16(offset, VERSION, true);
  view.setUint16(offset + 2, UTF8_NAMES, true);
  // 0 stores the bytes as they are, without compression.
  view.setUint16(offset + 4, 0, true);
  view.setUint16(offset + 6, 0, true);
  view.setUint16(offset + 8, DATE, true);
  view.setUint32(offset + 10, file.checksum, true);
  view.setUint32(offset + 14, file.size, true);
  view.setUint32(offset + 18, file.size, true);
  view.setUint16(offset + 22, file.nameLength, true);
}

/** Packs text files into a zip. The files keep their size, so it needs no library. */
export default function createZip(
  files: ReadonlyMap<string, string>,
  mimeType: string,
): Blob {
  const encoder = new TextEncoder();
  const parts: Array<BlobPart> = [];
  const centralParts: Array<BlobPart> = [];
  let offset = 0;
  let centralSize = 0;
  for (const [path, text] of files) {
    const pathBytes = encoder.encode(path);
    const content = encoder.encode(text);
    const file = {
      checksum: getChecksum(content),
      size: content.length,
      nameLength: pathBytes.length,
    };
    const local = new DataView(new ArrayBuffer(LOCAL_HEADER_SIZE));
    local.setUint32(0, 0x04034b50, true);
    writeSharedFields(local, 4, file);
    const central = new DataView(new ArrayBuffer(CENTRAL_HEADER_SIZE));
    central.setUint32(0, 0x02014b50, true);
    central.setUint16(4, VERSION, true);
    writeSharedFields(central, 6, file);
    central.setUint32(42, offset, true);
    parts.push(local.buffer, pathBytes, content);
    centralParts.push(central.buffer, pathBytes);
    offset += LOCAL_HEADER_SIZE + pathBytes.length + content.length;
    centralSize += CENTRAL_HEADER_SIZE + pathBytes.length;
  }
  const end = new DataView(new ArrayBuffer(END_SIZE));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.size, true);
  end.setUint16(10, files.size, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...centralParts, end.buffer], { type: mimeType });
}
