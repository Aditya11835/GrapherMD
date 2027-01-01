// Google Drive REST calls used by sync, sent through the platform's authorized request channel:
// list every file the app created, create folders, upload (resumable, so large attachments work),
// download, rename or move a file in place, check a folder for contents, and move to Drive's trash. With the drive.file scope only the app's own files are visible.

import type { CloudAccountAdapter, CloudRequest, CloudResponse } from '../adapters';

const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';
export const FOLDER_MIME_TYPE = 'application/vnd.google-apps.folder';
const LIST_FIELDS = 'nextPageToken,files(id,name,mimeType,parents,md5Checksum,appProperties)';
const DEVICE_PROPERTY = 'graphermdDevice';

export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  parents: string[];
  md5Checksum?: string;
  appProperties?: Record<string, string>;
}

export class DriveRequestError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const textDecoder = new TextDecoder();

function errorMessageOf(response: CloudResponse): string {
  try {
    const parsed = JSON.parse(textDecoder.decode(response.body)) as { error?: { message?: unknown } };
    if (typeof parsed.error?.message === 'string') return `Google Drive: ${parsed.error.message}`;
  } catch {
    // Not JSON; fall through to the status code.
  }
  return `Google Drive request failed (${response.status}).`;
}

async function send(cloud: CloudAccountAdapter, request: CloudRequest): Promise<CloudResponse> {
  const response = await cloud.request(request);
  if (response.status >= 400) throw new DriveRequestError(response.status, errorMessageOf(response));
  return response;
}

async function sendForJson<Result>(cloud: CloudAccountAdapter, request: CloudRequest): Promise<Result> {
  return JSON.parse(textDecoder.decode((await send(cloud, request)).body)) as Result;
}

const jsonRequest = (method: CloudRequest['method'], url: string, body: unknown): CloudRequest => ({
  method,
  url,
  headers: { 'Content-Type': 'application/json; charset=UTF-8' },
  body: JSON.stringify(body),
});

export async function listAppFiles(cloud: CloudAccountAdapter): Promise<DriveFile[]> {
  const files: DriveFile[] = [];
  let pageToken: string | undefined;
  do {
    const query = new URLSearchParams({ q: 'trashed = false', fields: LIST_FIELDS, pageSize: '1000', spaces: 'drive' });
    if (pageToken) query.set('pageToken', pageToken);
    const page = await sendForJson<{ files?: DriveFile[]; nextPageToken?: string }>(cloud, { method: 'GET', url: `${DRIVE_API}/files?${query}` });
    files.push(...(page.files ?? []).map((file) => ({ ...file, parents: file.parents ?? [] })));
    pageToken = page.nextPageToken;
  } while (pageToken);
  return files;
}

export async function createFolder(cloud: CloudAccountAdapter, name: string, parentId: string): Promise<string> {
  const created = await sendForJson<{ id: string }>(cloud, jsonRequest('POST', `${DRIVE_API}/files?fields=id`, { name, mimeType: FOLDER_MIME_TYPE, parents: [parentId] }));
  return created.id;
}

export type UploadTarget = { kind: 'new'; name: string; parentId: string } | { kind: 'existing'; fileId: string };

// Resumable upload: one request opens a session with the metadata, a second sends the bytes.
export async function uploadFile(cloud: CloudAccountAdapter, target: UploadTarget, bytes: Uint8Array, deviceName: string): Promise<string> {
  const appProperties = { [DEVICE_PROPERTY]: deviceName };
  const sessionRequest =
    target.kind === 'new'
      ? jsonRequest('POST', `${UPLOAD_API}/files?uploadType=resumable&fields=id`, { name: target.name, parents: [target.parentId], appProperties })
      : jsonRequest('PATCH', `${UPLOAD_API}/files/${encodeURIComponent(target.fileId)}?uploadType=resumable&fields=id`, { appProperties });
  sessionRequest.headers = { ...sessionRequest.headers, 'X-Upload-Content-Length': String(bytes.byteLength) };
  const session = await send(cloud, sessionRequest);
  const sessionUrl = session.headers.location;
  if (!sessionUrl) throw new Error('Google Drive did not start the upload.');
  const uploaded = await sendForJson<{ id: string }>(cloud, { method: 'PUT', url: sessionUrl, body: bytes });
  return uploaded.id;
}

export async function downloadFile(cloud: CloudAccountAdapter, fileId: string): Promise<Uint8Array> {
  return (await send(cloud, { method: 'GET', url: `${DRIVE_API}/files/${encodeURIComponent(fileId)}?alt=media` })).body;
}

export interface DriveFileMove {
  name: string;
  fromParentId: string | undefined;
  toParentId: string;
}

// Renames and re-parents the same Drive file, so its ID and version history carry over.
export async function moveFile(cloud: CloudAccountAdapter, fileId: string, move: DriveFileMove): Promise<void> {
  const query = new URLSearchParams({ fields: 'id' });
  if (move.fromParentId !== move.toParentId) {
    query.set('addParents', move.toParentId);
    if (move.fromParentId) query.set('removeParents', move.fromParentId);
  }
  await send(cloud, jsonRequest('PATCH', `${DRIVE_API}/files/${encodeURIComponent(fileId)}?${query}`, { name: move.name }));
}

// Asks Drive itself, not the listing taken at the start of the sync, so nothing added since is missed.
export async function hasChildren(cloud: CloudAccountAdapter, folderId: string): Promise<boolean> {
  const query = new URLSearchParams({ q: `'${folderId}' in parents and trashed = false`, fields: 'files(id)', pageSize: '1', spaces: 'drive' });
  const page = await sendForJson<{ files?: unknown[] }>(cloud, { method: 'GET', url: `${DRIVE_API}/files?${query}` });
  return (page.files ?? []).length > 0;
}

// Trashed files stay restorable in Drive for 30 days.
export async function trashFile(cloud: CloudAccountAdapter, fileId: string): Promise<void> {
  await send(cloud, jsonRequest('PATCH', `${DRIVE_API}/files/${encodeURIComponent(fileId)}?fields=id`, { trashed: true }));
}

export function uploadingDeviceOf(file: DriveFile): string | null {
  return file.appProperties?.[DEVICE_PROPERTY] ?? null;
}
