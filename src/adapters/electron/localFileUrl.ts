// The app's own URL scheme for showing vault files (images) in the page, shared by the renderer, which
// builds the URLs, and the main process, which serves them after the same path checks as file reads.

export const LOCAL_FILE_SCHEME = 'graphermd-file';
const LOCAL_FILE_HOST = 'vault';

// The whole path is one encoded segment, so Windows drive letters and spaces survive URL parsing.
export function localFileUrl(filePath: string): string {
  return `${LOCAL_FILE_SCHEME}://${LOCAL_FILE_HOST}/${encodeURIComponent(filePath)}`;
}

export function filePathFromLocalUrl(url: string): string {
  return decodeURIComponent(new URL(url).pathname.slice(1));
}
