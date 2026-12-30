import { existsSync, lstatSync, realpathSync } from "node:fs";
import path from "node:path";

export const isPathInsideRoot = (realRoot, candidatePath) => {
  const relative = path.relative(realRoot, candidatePath);

  return (
    relative === "" ||
    (!relative.startsWith("..") && !path.isAbsolute(relative))
  );
};

const hasControlCharacters = (value) => {
  for (const ch of value) {
    const code = ch.codePointAt(0) ?? 0;

    if (code <= 0x1f || code === 0x7f) {
      return true;
    }
  }

  return false;
};

export const resolveSafeWorkspacePath = (
  workspaceRoot,
  rawTargetPath,
  { mustExist = true, label = "path" } = {}
) => {
  if (typeof rawTargetPath !== "string" || rawTargetPath.includes("\0")) {
    throw new Error(`Invalid ${label}: path contains forbidden null bytes.`);
  }

  if (hasControlCharacters(rawTargetPath)) {
    throw new Error(
      `Invalid ${label}: path contains forbidden control characters.`
    );
  }

  const trimmed = rawTargetPath.trim();

  if (trimmed.length === 0) {
    throw new Error(`Invalid ${label}: path cannot be empty.`);
  }

  const realRoot = realpathSync(path.resolve(workspaceRoot));
  const resolvedCandidate = path.resolve(realRoot, trimmed);

  if (!isPathInsideRoot(realRoot, resolvedCandidate)) {
    throw new Error(
      `Security error: ${label} "${trimmed}" resolves outside the workspace root.`
    );
  }

  if (existsSync(resolvedCandidate)) {
    const realTarget = realpathSync(resolvedCandidate);

    if (!isPathInsideRoot(realRoot, realTarget)) {
      throw new Error(
        `Security error: ${label} "${trimmed}" escapes the workspace root via symlink.`
      );
    }

    return {
      absolutePath: realTarget,
      realRoot,
      relativePath: path
        .relative(realRoot, realTarget)
        .split(path.sep)
        .join("/"),
    };
  }

  if (mustExist) {
    throw new Error(`Target ${label} does not exist: "${trimmed}".`);
  }

  let cursor = resolvedCandidate;

  while (!existsSync(cursor)) {
    const parent = path.dirname(cursor);

    if (parent === cursor) {
      throw new Error(
        `Security error: unable to verify ancestor directory for ${label} "${trimmed}".`
      );
    }

    cursor = parent;
  }

  const realAncestor = realpathSync(cursor);

  if (!isPathInsideRoot(realRoot, realAncestor)) {
    throw new Error(
      `Security error: ${label} "${trimmed}" escapes the workspace root via parent symlink.`
    );
  }

  const suffix = path.relative(cursor, resolvedCandidate);
  const finalAbsolute = path.resolve(realAncestor, suffix);

  if (!isPathInsideRoot(realRoot, finalAbsolute)) {
    throw new Error(
      `Security error: ${label} "${trimmed}" resolves outside the workspace root.`
    );
  }

  try {
    const stat = lstatSync(resolvedCandidate);

    if (stat.isSymbolicLink()) {
      throw new Error(
        `Security error: ${label} "${trimmed}" is a dangling symlink.`
      );
    }
  } catch (error) {
    if (error?.code !== "ENOENT") {
      throw error;
    }
  }

  return {
    absolutePath: finalAbsolute,
    realRoot,
    relativePath: path
      .relative(realRoot, finalAbsolute)
      .split(path.sep)
      .join("/"),
  };
};
