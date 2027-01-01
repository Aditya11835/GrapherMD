// The signed-in Google account in the main process: the client credentials baked in at build time,
// the refresh token kept encrypted on disk with the OS keychain (safeStorage), and short-lived
// access tokens refreshed on demand. Tokens never leave the main process.

import { app, safeStorage } from 'electron';
import fs from 'node:fs/promises';
import path from 'node:path';
import { isMissingFileError, writeFileAtomic } from './atomicWrite';

export const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const REVOKE_URL = 'https://oauth2.googleapis.com/revoke';
// Refreshes a little early so a token never expires halfway through a request.
const EXPIRY_MARGIN_MS = 60 * 1000;

export interface GoogleTokenResponse {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  scope?: string;
  id_token?: string;
}

interface StoredAccount {
  email: string;
  refreshToken: string;
}

let storedAccount: StoredAccount | null = null;
let accessToken: { value: string; expiresAt: number } | null = null;

export function googleClientCredentials(): { clientId: string; clientSecret: string } {
  const clientId = process.env.GRAPHERMD_GOOGLE_CLIENT_ID ?? '';
  const clientSecret = process.env.GRAPHERMD_GOOGLE_CLIENT_SECRET ?? '';
  if (!clientId || !clientSecret) throw new Error('Google Drive sync is not set up in this build of GrapherMD.');
  return { clientId, clientSecret };
}

function accountFilePath(): string {
  return path.join(app.getPath('userData'), 'google-account.json');
}

export async function loadStoredAccount(): Promise<void> {
  try {
    const saved = JSON.parse(await fs.readFile(accountFilePath(), 'utf-8')) as { email?: unknown; encryptedRefreshToken?: unknown };
    if (typeof saved.email !== 'string' || typeof saved.encryptedRefreshToken !== 'string') return;
    const refreshToken = safeStorage.decryptString(Buffer.from(saved.encryptedRefreshToken, 'base64'));
    storedAccount = { email: saved.email, refreshToken };
  } catch (error) {
    if (!isMissingFileError(error)) console.warn('Could not read the saved Google account.', error);
  }
}

// On Linux without a keyring, safeStorage still reports encryption as available but uses a
// hardcoded key ("basic_text"), which protects nothing, so that counts as unavailable.
function canEncryptSecurely(): boolean {
  if (!safeStorage.isEncryptionAvailable()) return false;
  return process.platform !== 'linux' || safeStorage.getSelectedStorageBackend() !== 'basic_text';
}

// Without OS encryption the account is kept for this session only, never written in plain text.
async function persistAccount(account: StoredAccount): Promise<void> {
  if (!canEncryptSecurely()) return;
  const encryptedRefreshToken = safeStorage.encryptString(account.refreshToken).toString('base64');
  await writeFileAtomic(accountFilePath(), JSON.stringify({ email: account.email, encryptedRefreshToken }));
}

export function signedInEmail(): string | null {
  return storedAccount?.email ?? null;
}

// Reads the email from the ID token. It came straight from Google's token endpoint over TLS, so its
// signature does not need checking here (OpenID Connect, section 3.1.3.7).
function emailFromIdToken(idToken: string | undefined): string {
  const payload = idToken?.split('.')[1];
  if (!payload) return 'Google account';
  const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as { email?: unknown };
  return typeof claims.email === 'string' ? claims.email : 'Google account';
}

export async function storeSignIn(tokens: GoogleTokenResponse): Promise<string> {
  if (!tokens.refresh_token) throw new Error('Google did not grant lasting access. Try signing in again.');
  const account = { email: emailFromIdToken(tokens.id_token), refreshToken: tokens.refresh_token };
  storedAccount = account;
  accessToken = { value: tokens.access_token, expiresAt: Date.now() + tokens.expires_in * 1000 };
  await persistAccount(account);
  return account.email;
}

export async function forgetAccount(shouldRevoke: boolean): Promise<void> {
  const account = storedAccount;
  storedAccount = null;
  accessToken = null;
  await fs.rm(accountFilePath(), { force: true });
  if (shouldRevoke && account) {
    await fetch(REVOKE_URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ token: account.refreshToken }) }).catch(() => undefined);
  }
}

export class SignInExpiredError extends Error {
  constructor() {
    super('Your Google sign-in has expired. Sign in again in Settings > Sync.');
  }
}

async function refreshAccessToken(account: StoredAccount): Promise<string> {
  const { clientId, clientSecret } = googleClientCredentials();
  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ refresh_token: account.refreshToken, client_id: clientId, client_secret: clientSecret, grant_type: 'refresh_token' }),
  });
  // invalid_grant: the user revoked access, or a Testing-mode token passed its 7 days.
  if (response.status === 400 || response.status === 401) throw new SignInExpiredError();
  if (!response.ok) throw new Error(`Could not reach Google (${response.status}).`);
  const tokens = (await response.json()) as GoogleTokenResponse;
  accessToken = { value: tokens.access_token, expiresAt: Date.now() + tokens.expires_in * 1000 };
  return tokens.access_token;
}

export async function currentAccessToken(shouldForceRefresh = false): Promise<string> {
  if (!storedAccount) throw new Error('Sign in to Google in Settings > Sync first.');
  if (!shouldForceRefresh && accessToken && accessToken.expiresAt - EXPIRY_MARGIN_MS > Date.now()) return accessToken.value;
  return refreshAccessToken(storedAccount);
}
