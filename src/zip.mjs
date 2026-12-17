import { inflateRawSync } from "node:zlib";

import {
  MAX_ARCHIVE_ENTRIES,
  MAX_ARCHIVE_UNCOMPRESSED_BYTES,
  MAX_SINGLE_FILE_BYTES,
} from "./constants.mjs";

const ZIP_EOCD_SIGNATURE = 0x06_05_4b_50;
const ZIP_CD_SIGNATURE = 0x02_01_4b_50;
const ZIP_LFH_SIGNATURE = 0x04_03_4b_50;
const ZIP_MAX_COMMENT_LENGTH = 65_535;
const ZIP_UTF8_FLAG = 0x0800;

const ZIP_NAME_UTF8_DECODER = new TextDecoder("utf-8", { fatal: false });
const ZIP_NAME_LATIN1_DECODER = new TextDecoder("latin1");

const findEocdOffset = (buffer) => {
  const minOffset = Math.max(
    0,
    buffer.byteLength - 22 - ZIP_MAX_COMMENT_LENGTH
  );

  for (let offset = buffer.byteLength - 22; offset >= minOffset; offset -= 1) {
    if (buffer.readUInt32LE(offset) === ZIP_EOCD_SIGNATURE) {
      const commentLength = buffer.readUInt16LE(offset + 20);

      if (offset + 22 + commentLength === buffer.byteLength) {
        return offset;
      }
    }
  }

  return -1;
};

const hasUnsafeZipPath = (entryName) => {
  const normalized = entryName.replaceAll("\\", "/");

  if (normalized.startsWith("/") || /^[A-Za-z]:/u.test(normalized)) {
    return true;
  }

  return normalized.split("/").some((segment) => segment === "..");
};

export const readZipEntries = (
  rawBytes,
  {
    maxEntries = MAX_ARCHIVE_ENTRIES,
    maxSingleFileBytes = MAX_SINGLE_FILE_BYTES,
    maxUncompressedBytes = MAX_ARCHIVE_UNCOMPRESSED_BYTES,
  } = {}
) => {
  const buffer = Buffer.isBuffer(rawBytes)
    ? rawBytes
    : Buffer.from(rawBytes.buffer, rawBytes.byteOffset, rawBytes.byteLength);

  if (buffer.byteLength < 22) {
    throw new Error(
      "Invalid ZIP archive: file is too small to contain an EOCD header."
    );
  }

  const eocdOffset = findEocdOffset(buffer);

  if (eocdOffset === -1) {
    throw new Error(
      "Invalid ZIP archive: End of Central Directory (EOCD) record not found."
    );
  }

  const diskNumber = buffer.readUInt16LE(eocdOffset + 4);
  const cdStartDisk = buffer.readUInt16LE(eocdOffset + 6);
  const totalEntries = buffer.readUInt16LE(eocdOffset + 10);
  const cdSize = buffer.readUInt32LE(eocdOffset + 12);
  const cdOffset = buffer.readUInt32LE(eocdOffset + 16);

  if (diskNumber !== 0 || cdStartDisk !== 0) {
    throw new Error("Multi-disk ZIP archives are not supported.");
  }

  if (
    totalEntries === 0xffff ||
    cdSize === 0xffff_ffff ||
    cdOffset === 0xffff_ffff
  ) {
    throw new Error("ZIP64 archives are not supported for DORA RoI packages.");
  }

  if (totalEntries > maxEntries) {
    throw new Error(
      `Archive exceeds maximum entry limit of ${maxEntries} files (found ${totalEntries}).`
    );
  }

  if (cdOffset + cdSize > eocdOffset) {
    throw new Error(
      "Invalid ZIP archive: Central Directory extends beyond archive bounds."
    );
  }

  const entries = [];
  let cursor = cdOffset;
  let totalUncompressed = 0;

  for (let i = 0; i < totalEntries; i += 1) {
    if (cursor + 46 > buffer.byteLength) {
      throw new Error(
        "Invalid ZIP archive: truncated Central Directory entry."
      );
    }

    if (buffer.readUInt32LE(cursor) !== ZIP_CD_SIGNATURE) {
      throw new Error(
        `Invalid ZIP archive: bad Central Directory signature at entry ${i + 1}.`
      );
    }

    const flags = buffer.readUInt16LE(cursor + 8);
    const compressionMethod = buffer.readUInt16LE(cursor + 10);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const uncompressedSize = buffer.readUInt32LE(cursor + 24);
    const fileNameLength = buffer.readUInt16LE(cursor + 28);
    const extraLength = buffer.readUInt16LE(cursor + 30);
    const commentLength = buffer.readUInt16LE(cursor + 32);
    const localHeaderOffset = buffer.readUInt32LE(cursor + 42);

    const nameStart = cursor + 46;
    const nameEnd = nameStart + fileNameLength;

    if (nameEnd + extraLength + commentLength > buffer.byteLength) {
      throw new Error("Invalid ZIP archive: truncated entry metadata.");
    }

    const nameBytes = buffer.subarray(nameStart, nameEnd);
    const rawName =
      (flags & ZIP_UTF8_FLAG) !== 0
        ? ZIP_NAME_UTF8_DECODER.decode(nameBytes)
        : ZIP_NAME_LATIN1_DECODER.decode(nameBytes);

    cursor = nameEnd + extraLength + commentLength;

    if (hasUnsafeZipPath(rawName)) {
      throw new Error(
        `Security error: ZIP entry "${rawName}" attempts path traversal outside the archive root.`
      );
    }

    const isDirectory = rawName.endsWith("/") || rawName.endsWith("\\");

    if (isDirectory) {
      entries.push({
        bytes: new Uint8Array(0),
        isDirectory: true,
        rawPath: rawName,
      });
      continue;
    }

    if (
      uncompressedSize > maxSingleFileBytes ||
      (compressionMethod === 0 && compressedSize > maxSingleFileBytes)
    ) {
      throw new Error(
        `Archive entry "${rawName}" exceeds maximum single-file limit of ${Math.round(maxSingleFileBytes / (1024 * 1024))} MB.`
      );
    }

    if (localHeaderOffset + 30 > buffer.byteLength) {
      throw new Error(
        `Invalid ZIP archive: local header offset out of bounds for "${rawName}".`
      );
    }

    if (buffer.readUInt32LE(localHeaderOffset) !== ZIP_LFH_SIGNATURE) {
      throw new Error(
        `Invalid ZIP archive: invalid Local File Header signature for "${rawName}".`
      );
    }

    const lfhNameLen = buffer.readUInt16LE(localHeaderOffset + 26);
    const lfhExtraLen = buffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + lfhNameLen + lfhExtraLen;
    const dataEnd = dataStart + compressedSize;

    if (dataEnd > buffer.byteLength) {
      throw new Error(
        `Invalid ZIP archive: compressed payload out of bounds for "${rawName}".`
      );
    }

    const compressedSlice = buffer.subarray(dataStart, dataEnd);
    let data;

    if (compressionMethod === 0) {
      data = new Uint8Array(compressedSlice);
    } else if (compressionMethod === 8) {
      const inflated = inflateRawSync(compressedSlice, {
        maxOutputLength: Math.min(
          maxSingleFileBytes,
          maxUncompressedBytes - totalUncompressed
        ),
      });
      data = new Uint8Array(
        inflated.buffer,
        inflated.byteOffset,
        inflated.byteLength
      );
    } else {
      throw new Error(
        `Unsupported ZIP compression method ${compressionMethod} for "${rawName}". Only stored (0) and deflate (8) are supported.`
      );
    }

    if (data.byteLength > maxSingleFileBytes) {
      throw new Error(
        `Archive entry "${rawName}" exceeds maximum single-file limit of ${Math.round(maxSingleFileBytes / (1024 * 1024))} MB.`
      );
    }

    totalUncompressed += data.byteLength;

    if (totalUncompressed > maxUncompressedBytes) {
      throw new Error(
        `Archive exceeds maximum total uncompressed size limit of ${Math.round(maxUncompressedBytes / (1024 * 1024))} MB.`
      );
    }

    entries.push({ bytes: data, isDirectory: false, rawPath: rawName });
  }

  return entries;
};
