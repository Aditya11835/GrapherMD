// Pure helpers for files attached to pages: the vault folder they are stored in, safe and unique-ready
// file names, telling images from other files, which hrefs point at an attached file, and file sizes.

import { isExternalHref } from './linkPaths';
import { getBaseName, hasMarkdownExtension, safeFileStem } from './paths';

export const ATTACHMENTS_FOLDER_NAME = 'attachments';

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.avif', '.bmp', '.ico']);
export const IMAGE_DIALOG_EXTENSIONS = [...IMAGE_EXTENSIONS].map((extension) => extension.slice(1));
const FILE_EXTENSION_PATTERN = /\.[a-z0-9]{1,10}$/i;
const SIZE_UNITS = ['KB', 'MB', 'GB', 'TB'];
const BYTES_PER_UNIT = 1024;

export interface FileNameParts {
  stem: string;
  extension: string;
}

export function splitFileName(fileName: string): FileNameParts {
  const extension = FILE_EXTENSION_PATTERN.exec(fileName)?.[0] ?? '';
  return { stem: fileName.slice(0, fileName.length - extension.length), extension: extension.toLowerCase() };
}

export function isImageFileName(fileName: string): boolean {
  return IMAGE_EXTENSIONS.has(splitFileName(fileName).extension);
}

// Square brackets and other Markdown-hostile characters are dropped, so the name stays one link token.
export function safeAttachmentFileName(fileName: string): string {
  const { stem, extension } = splitFileName(getBaseName(fileName));
  return `${safeFileStem(stem)}${extension}`;
}

// "photo.png", then "photo 2.png", "photo 3.png"...
export function numberedFileName(fileName: string, copyNumber: number): string {
  if (copyNumber <= 1) return fileName;
  const { stem, extension } = splitFileName(fileName);
  return `${stem} ${copyNumber}${extension}`;
}

// Clipboard images arrive with a generic name such as "image.png"; they are named by the time instead.
export function pastedImageFileName(pastedAt: Date, extension: string): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  const datePart = `${pastedAt.getFullYear()}${pad(pastedAt.getMonth() + 1)}${pad(pastedAt.getDate())}`;
  const timePart = `${pad(pastedAt.getHours())}${pad(pastedAt.getMinutes())}${pad(pastedAt.getSeconds())}`;
  return `Pasted image ${datePart}${timePart}${extension}`;
}

// A relative link to a file that is not a page, such as "attachments/report.pdf".
export function isAttachmentHref(href: string): boolean {
  const pathPart = href.split(/[?#]/)[0] ?? '';
  if (!pathPart || isExternalHref(href) || pathPart.startsWith('/')) return false;
  return FILE_EXTENSION_PATTERN.test(pathPart) && !hasMarkdownExtension(pathPart) && !pathPart.toLowerCase().endsWith('.markdown');
}

export function formatFileSize(sizeBytes: number): string {
  if (sizeBytes < BYTES_PER_UNIT) return `${sizeBytes} B`;
  let size = sizeBytes / BYTES_PER_UNIT;
  let unitIndex = 0;
  while (size >= BYTES_PER_UNIT && unitIndex < SIZE_UNITS.length - 1) {
    size /= BYTES_PER_UNIT;
    unitIndex += 1;
  }
  return `${size < 10 ? size.toFixed(1) : Math.round(size)} ${SIZE_UNITS[unitIndex]}`;
}
