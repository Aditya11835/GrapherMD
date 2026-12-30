// Google sign-in for the desktop app: opens Google's consent page in the system browser (Google
// blocks sign-in inside app windows), receives the answer on a one-time loopback address, and trades
// it for tokens. PKCE and a random state value keep another program from finishing the sign-in.

import { shell } from 'electron';
import { createHash, randomBytes } from 'node:crypto';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { googleClientCredentials, GOOGLE_TOKEN_URL, type GoogleTokenResponse } from './googleTokens';

const AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
export const DRIVE_FILE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const REQUESTED_SCOPES = ['openid', 'email', DRIVE_FILE_SCOPE].join(' ');
const SIGN_IN_TIMEOUT_MS = 5 * 60 * 1000;

const FINISHED_PAGE = `<!doctype html><meta charset="utf-8"><title>GrapherMD</title>
<body style="font-family: system-ui, sans-serif; display: grid; place-items: center; height: 90vh; color: #262a28">
<p>You can close this tab and return to GrapherMD.</p></body>`;

let cancelPendingSignIn: (() => void) | null = null;

const base64Url = (bytes: Buffer) => bytes.toString('base64url');

function authorizeUrl(redirectUri: string, codeChallenge: string, state: string): string {
  const url = new URL(AUTHORIZE_URL);
  url.search = new URLSearchParams({
    client_id: googleClientCredentials().clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: REQUESTED_SCOPES,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    state,
    access_type: 'offline',
    // Asks for consent every time so Google always returns a refresh token.
    prompt: 'consent',
  }).toString();
  return url.href;
}

function messageForError(errorCode: string): string {
  return errorCode === 'access_denied' ? 'Sign-in was cancelled.' : `Google sign-in failed (${errorCode}).`;
}

// Resolves with the authorization code from the first request to the loopback address that carries the right state.
function waitForCode(server: http.Server, expectedState: string): Promise<string> {
  return new Promise((resolve, reject) => {
    server.on('request', (request, response) => {
      const url = new URL(request.url ?? '/', 'http://127.0.0.1');
      if (url.searchParams.get('state') !== expectedState) {
        response.writeHead(404).end();
        return;
      }
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(FINISHED_PAGE);
      const code = url.searchParams.get('code');
      const errorCode = url.searchParams.get('error');
      if (code) resolve(code);
      else reject(new Error(messageForError(errorCode ?? 'no_code')));
    });
  });
}

async function exchangeCode(code: string, codeVerifier: string, redirectUri: string): Promise<GoogleTokenResponse> {
  const { clientId, clientSecret } = googleClientCredentials();
  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code, code_verifier: codeVerifier, redirect_uri: redirectUri, client_id: clientId, client_secret: clientSecret, grant_type: 'authorization_code' }),
  });
  if (!response.ok) throw new Error(`Google sign-in failed (${response.status}).`);
  return (await response.json()) as GoogleTokenResponse;
}

function listenOnLoopback(server: http.Server): Promise<string> {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${(server.address() as AddressInfo).port}`));
  });
}

function cancellation(): Promise<never> {
  return new Promise((_resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Sign-in timed out. Try again.')), SIGN_IN_TIMEOUT_MS);
    cancelPendingSignIn = () => {
      clearTimeout(timeout);
      reject(new Error('Sign-in was cancelled.'));
    };
  });
}

// Runs the whole browser sign-in and returns Google's token response. Only one runs at a time.
export async function signInWithBrowser(): Promise<GoogleTokenResponse> {
  cancelPendingSignIn?.();
  const server = http.createServer();
  try {
    const redirectUri = await listenOnLoopback(server);
    const codeVerifier = base64Url(randomBytes(32));
    const codeChallenge = base64Url(createHash('sha256').update(codeVerifier).digest());
    const state = base64Url(randomBytes(16));
    const codeReceived = waitForCode(server, state);
    await shell.openExternal(authorizeUrl(redirectUri, codeChallenge, state));
    const code = await Promise.race([codeReceived, cancellation()]);
    return await exchangeCode(code, codeVerifier, redirectUri);
  } finally {
    cancelPendingSignIn = null;
    server.close();
  }
}

export function cancelSignIn(): void {
  cancelPendingSignIn?.();
}
