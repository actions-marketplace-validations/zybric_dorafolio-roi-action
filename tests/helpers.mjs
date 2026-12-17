import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { deflateRawSync } from "node:zlib";

const TESTS_DIR = path.dirname(fileURLToPath(import.meta.url));
export const ACTION_ROOT = path.resolve(TESTS_DIR, "..");
export const VALID_FIXTURE_DIR = path.join(
  ACTION_ROOT,
  "fixtures",
  "valid-dora-roi"
);

export const TEST_LEIS = Object.freeze({
  bloomberg: "5493001KJTIIGC8Y1R12",
  deutscheBank: "7LTWFZYICNSX8D621K86",
  invalidChecksum: "7LTWFZYICNSX8D621K87",
  sap: "529900T8BM49AURSDO55",
});

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);

  for (let i = 0; i < 256; i += 1) {
    let c = i;

    for (let j = 0; j < 8; j += 1) {
      c = (c & 1) !== 0 ? 0xed_b8_83_20 ^ (c >>> 1) : c >>> 1;
    }

    table[i] = c >>> 0;
  }

  return table;
})();

const crc32 = (buffer) => {
  let crc = 0xff_ff_ff_ff;

  for (const byte of buffer) {
    crc = CRC32_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }

  return (crc ^ 0xff_ff_ff_ff) >>> 0;
};

export const buildZipBuffer = (entriesMap, { compress = true } = {}) => {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  let count = 0;

  const iterable =
    entriesMap instanceof Map
      ? entriesMap.entries()
      : Object.entries(entriesMap);

  for (const [entryName, rawContent] of iterable) {
    const nameBuf = Buffer.from(entryName, "utf-8");
    const isDir = entryName.endsWith("/") || entryName.endsWith("\\");
    const uncompressedBuf = isDir
      ? Buffer.alloc(0)
      : Buffer.isBuffer(rawContent)
        ? rawContent
        : typeof rawContent === "string"
          ? Buffer.from(rawContent, "utf-8")
          : Buffer.from(rawContent);

    const useDeflate = compress && !isDir && uncompressedBuf.byteLength > 0;
    const payloadBuf = useDeflate
      ? deflateRawSync(uncompressedBuf)
      : uncompressedBuf;
    const method = useDeflate ? 8 : 0;
    const checksum = crc32(uncompressedBuf);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04_03_4b_50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(payloadBuf.byteLength, 18);
    localHeader.writeUInt32LE(uncompressedBuf.byteLength, 22);
    localHeader.writeUInt16LE(nameBuf.byteLength, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, payloadBuf);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02_01_4b_50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(payloadBuf.byteLength, 20);
    centralHeader.writeUInt32LE(uncompressedBuf.byteLength, 24);
    centralHeader.writeUInt16LE(nameBuf.byteLength, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);

    offset +=
      localHeader.byteLength + nameBuf.byteLength + payloadBuf.byteLength;
    count += 1;
  }

  const centralDirBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06_05_4b_50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(count, 8);
  eocd.writeUInt16LE(count, 10);
  eocd.writeUInt32LE(centralDirBuf.byteLength, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDirBuf, eocd]);
};

export const loadValidFixtureEntriesMap = (
  rootPrefix = "DORA_ROI_2027_VALID"
) => {
  const map = new Map();

  const walk = (dir) => {
    for (const dirent of readdirSync(dir, { withFileTypes: true }).sort(
      (a, b) => a.name.localeCompare(b.name)
    )) {
      const fullPath = path.join(dir, dirent.name);

      if (dirent.isDirectory()) {
        walk(fullPath);
      } else if (dirent.isFile()) {
        const rel = path
          .relative(VALID_FIXTURE_DIR, fullPath)
          .split(path.sep)
          .join("/");
        const key = rootPrefix ? `${rootPrefix}/${rel}` : rel;
        map.set(key, readFileSync(fullPath));
      }
    }
  };

  walk(VALID_FIXTURE_DIR);

  return map;
};
