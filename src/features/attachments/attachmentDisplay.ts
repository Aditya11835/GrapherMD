// How an attachment's href is named on the page when there is nothing better to show: its decoded
// file name.

import { getBaseName } from '../../core/paths';

export function attachmentDisplayName(href: string): string {
  const fileName = getBaseName(href.split(/[?#]/)[0] ?? '');
  try {
    return decodeURIComponent(fileName);
  } catch {
    return fileName;
  }
}
