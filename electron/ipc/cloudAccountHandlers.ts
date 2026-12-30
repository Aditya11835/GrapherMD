// IPC for the Google account used by sync: sign in (in the system browser), sign out, the signed-in
// email, and Drive API requests made on the renderer's behalf with the account's access token.
// Every window hears about sign-in changes, so the workspace and settings stay in step.

import { BrowserWindow, ipcMain, net } from 'electron';
import os from 'node:os';
import type { CloudRequest, CloudRequestMethod, CloudResponse } from '../../src/adapters/CloudAccount';
import { IpcChannel } from './channels';
import { cancelSignIn, DRIVE_FILE_SCOPE, signInWithBrowser } from './googleSignIn';
import { currentAccessToken, forgetAccount, SignInExpiredError, signedInEmail, storeSignIn } from './googleTokens';

const DRIVE_API_PREFIXES = ['https://www.googleapis.com/drive/v3/', 'https://www.googleapis.com/upload/drive/v3/'];
const REQUEST_METHODS: readonly CloudRequestMethod[] = ['GET', 'POST', 'PATCH', 'PUT'];

function broadcastAccount(): void {
  const email = signedInEmail();
  for (const window of BrowserWindow.getAllWindows()) window.webContents.send(IpcChannel.cloudAccountChanged, email ? { email } : null);
}

// Only Drive API calls are relayed, so the renderer cannot use the token anywhere else.
function parseCloudRequest(value: unknown): CloudRequest {
  if (typeof value !== 'object' || value === null) throw new Error('Expected a Drive request.');
  const { method, url, headers, body } = value as Record<string, unknown>;
  if (!REQUEST_METHODS.some((allowed) => allowed === method)) throw new Error('Unsupported request method.');
  if (typeof url !== 'string' || !DRIVE_API_PREFIXES.some((prefix) => url.startsWith(prefix))) throw new Error('Only Google Drive API requests are allowed.');
  const isHeaderMap = typeof headers === 'object' && headers !== null && Object.values(headers).every((headerValue) => typeof headerValue === 'string');
  if (headers !== undefined && !isHeaderMap) throw new Error('Request headers must be text.');
  if (body !== undefined && typeof body !== 'string' && !(body instanceof Uint8Array)) throw new Error('Request body must be text or bytes.');
  return { method: method as CloudRequestMethod, url, headers: headers as Record<string, string> | undefined, body };
}

async function sendWithToken(request: CloudRequest, accessToken: string): Promise<CloudResponse> {
  const response = await net.fetch(request.url, {
    method: request.method,
    headers: { ...request.headers, Authorization: `Bearer ${accessToken}` },
    body: typeof request.body === 'string' || request.body === undefined ? request.body : Buffer.from(request.body),
  });
  const headers: Record<string, string> = {};
  response.headers.forEach((headerValue, headerName) => {
    headers[headerName.toLowerCase()] = headerValue;
  });
  return { status: response.status, headers, body: new Uint8Array(await response.arrayBuffer()) };
}

// A 401 can mean the token was revoked early; one refresh and retry tells that apart from expiry.
async function relayDriveRequest(rawRequest: unknown): Promise<CloudResponse> {
  const request = parseCloudRequest(rawRequest);
  try {
    const response = await sendWithToken(request, await currentAccessToken());
    if (response.status !== 401) return response;
    return await sendWithToken(request, await currentAccessToken(true));
  } catch (error) {
    if (error instanceof SignInExpiredError) {
      await forgetAccount(false);
      broadcastAccount();
    }
    throw error;
  }
}

async function signIn(): Promise<{ email: string }> {
  const tokens = await signInWithBrowser();
  // Google lets people untick the Drive box on the consent page; sync cannot work without it.
  if (!tokens.scope?.split(' ').includes(DRIVE_FILE_SCOPE)) {
    throw new Error('GrapherMD needs access to its files in your Google Drive. Sign in again and keep the Google Drive box ticked.');
  }
  const email = await storeSignIn(tokens);
  broadcastAccount();
  return { email };
}

export function registerCloudAccountHandlers(): void {
  ipcMain.handle(IpcChannel.getCloudAccount, () => {
    const email = signedInEmail();
    return email ? { email } : null;
  });
  ipcMain.handle(IpcChannel.signInToCloud, () => signIn());
  ipcMain.on(IpcChannel.cancelCloudSignIn, () => cancelSignIn());
  ipcMain.handle(IpcChannel.signOutOfCloud, async () => {
    await forgetAccount(true);
    broadcastAccount();
  });
  ipcMain.handle(IpcChannel.cloudRequest, (_event, request: unknown) => relayDriveRequest(request));
  ipcMain.handle(IpcChannel.getDeviceName, () => os.hostname());
}
