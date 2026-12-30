// Names for conflict copies: when a file changed on two devices, the other device's version is kept
// beside it as "Ideas (conflict, phone, 2026-12-24).md", numbered if that name is already taken.

import { splitFileName } from './attachmentFiles';
import { safeFileStem } from './paths';
import { uniqueName } from './uniqueNames';

function localDateStamp(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function conflictCopyName(fileName: string, deviceName: string, date: Date, isTaken: (candidate: string) => boolean): string {
  const { stem, extension } = splitFileName(fileName);
  const device = safeFileStem(deviceName.trim() || 'other device');
  const copyStem = uniqueName(`${stem} (conflict, ${device}, ${localDateStamp(date)})`, (candidate) => isTaken(`${candidate}${extension}`));
  return `${copyStem}${extension}`;
}
