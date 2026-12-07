const MARKDOWN_EXTENSION = '.md';
const RESERVED_FILE_NAME_CHARACTERS = '<>:"/\\|?*';
const FIRST_PRINTABLE_CHAR_CODE = 32;
const WINDOWS_RESERVED_NAMES = /^(con|prn|aux|nul|com\d|lpt\d)$/i;

export function toPosixPath(filePath: string): string {
  return filePath.replace(/\\/g, '/');
}

// Node accepts forward slashes on every platform, so renderer paths are joined with "/".
export function joinPath(...segments: string[]): string {
  const joined = segments
    .filter((segment) => segment.length > 0)
    .map(toPosixPath)
    .join('/');
  return joined.replace(/(?<!^)\/{2,}/g, '/');
}

export function getBaseName(filePath: string): string {
  const parts = toPosixPath(filePath).split('/');
  return parts[parts.length - 1] ?? '';
}

export function getDirName(filePath: string): string {
  const posixPath = toPosixPath(filePath);
  const lastSlashIndex = posixPath.lastIndexOf('/');
  return lastSlashIndex <= 0 ? '' : posixPath.slice(0, lastSlashIndex);
}

export function hasMarkdownExtension(filePath: string): boolean {
  return filePath.toLowerCase().endsWith(MARKDOWN_EXTENSION);
}

export function stripMarkdownExtension(fileName: string): string {
  return hasMarkdownExtension(fileName) ? fileName.slice(0, -MARKDOWN_EXTENSION.length) : fileName;
}

export function ensureMarkdownExtension(fileName: string): string {
  return hasMarkdownExtension(fileName) ? fileName : `${fileName}${MARKDOWN_EXTENSION}`;
}

export function pageTitleFromPath(filePath: string): string {
  return stripMarkdownExtension(getBaseName(filePath));
}

function isUnsafeFileNameCharacter(character: string): boolean {
  return character.charCodeAt(0) < FIRST_PRINTABLE_CHAR_CODE || RESERVED_FILE_NAME_CHARACTERS.includes(character);
}

export function safeFileStem(title: string): string {
  const cleanedTitle = Array.from(title, (character) => (isUnsafeFileNameCharacter(character) ? ' ' : character))
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/, '');
  const isUsable = cleanedTitle.length > 0 && !WINDOWS_RESERVED_NAMES.test(cleanedTitle);
  return isUsable ? cleanedTitle : `Untitled ${cleanedTitle}`.trim();
}

export function fileNameFromPageTitle(pageTitle: string): string {
  return ensureMarkdownExtension(safeFileStem(pageTitle));
}

export function isPathInside(parentPath: string, candidatePath: string): boolean {
  const normalizedParent = toPosixPath(parentPath).replace(/\/+$/, '');
  const normalizedCandidate = toPosixPath(candidatePath).replace(/\/+$/, '');
  return normalizedCandidate === normalizedParent || normalizedCandidate.startsWith(`${normalizedParent}/`);
}

export function isWithinFolder(relativePath: string, folderRelativePath: string): boolean {
  return relativePath.toLowerCase().startsWith(`${folderRelativePath.toLowerCase()}/`);
}

export function replaceFolderPrefix(relativePath: string, fromFolder: string, toFolder: string): string {
  return `${toFolder}${relativePath.slice(fromFolder.length)}`;
}
