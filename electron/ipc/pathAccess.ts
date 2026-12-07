// Main-process allow-list for file access from the renderer.
// Only the vaults location, folders and files the user picked in a dialog, and (for permanent
// deletion) items inside the Bin may be touched; everything else is rejected.

import path from 'node:path';

const BIN_FOLDER_NAME = '.bin';

const allowedRootPaths = new Set<string>();
const allowedFilePaths = new Set<string>();
let binRootPath: string | null = null;

export function allowRootPath(rootPath: string): void {
  allowedRootPaths.add(path.resolve(rootPath));
}

export function allowFilePath(filePath: string): void {
  allowedFilePaths.add(path.resolve(filePath));
}

export function isAllowedRootPath(rootPath: string): boolean {
  return allowedRootPaths.has(path.resolve(rootPath));
}

export function setVaultsRootPath(vaultsRootPath: string): void {
  allowRootPath(vaultsRootPath);
  binRootPath = path.join(path.resolve(vaultsRootPath), BIN_FOLDER_NAME);
}

export function isInsideRoot(rootPath: string, targetPath: string): boolean {
  const relativePath = path.relative(rootPath, targetPath);
  return relativePath === '' || (!relativePath.startsWith('..') && !path.isAbsolute(relativePath));
}

function isStrictlyInside(rootPath: string, targetPath: string): boolean {
  return rootPath !== targetPath && isInsideRoot(rootPath, targetPath);
}

export function expectString(value: unknown, argumentName: string): string {
  if (typeof value !== 'string') throw new Error(`Expected ${argumentName} to be a string.`);
  return value;
}

// The renderer may only touch the vaults location, folders picked in a native dialog, or picked files.
export function resolveAllowedPath(rawPath: unknown): string {
  const requestedPath = expectString(rawPath, 'path');
  if (requestedPath.length === 0) throw new Error('Expected a non-empty path.');

  const resolvedPath = path.resolve(requestedPath);
  if (allowedFilePaths.has(resolvedPath)) return resolvedPath;
  for (const rootPath of allowedRootPaths) {
    if (isInsideRoot(rootPath, resolvedPath)) return resolvedPath;
  }
  throw new Error(`Access denied: ${resolvedPath} is outside the vaults location.`);
}

// Permanent deletion is only ever allowed for items already inside the Bin.
export function resolveBinnedPath(rawPath: unknown): string {
  const resolvedPath = resolveAllowedPath(rawPath);
  if (binRootPath && isStrictlyInside(binRootPath, resolvedPath)) return resolvedPath;
  throw new Error('Only items in the Bin can be deleted permanently.');
}
