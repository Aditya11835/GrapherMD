// Platform-neutral contract for the Google account used by sync: signing in and out, the account
// shown in settings, this device's name (for conflict copies), and authorized requests to the
// Google Drive API. Tokens stay inside the platform layer; callers only see responses.

import type { Unsubscribe } from './PlatformShell';

export interface CloudAccount {
  email: string;
}

export type CloudRequestMethod = 'GET' | 'POST' | 'PATCH' | 'PUT';

export interface CloudRequest {
  method: CloudRequestMethod;
  // Must be a Google Drive API address (https://www.googleapis.com/drive/v3/ or /upload/drive/v3/).
  url: string;
  headers?: Record<string, string>;
  body?: Uint8Array | string;
}

export interface CloudResponse {
  status: number;
  // Lower-case header names.
  headers: Record<string, string>;
  body: Uint8Array;
}

export interface CloudAccountAdapter {
  getAccount(): Promise<CloudAccount | null>;
  // Opens Google's sign-in in the browser; rejects when cancelled, timed out, or refused.
  signIn(): Promise<CloudAccount>;
  cancelSignIn(): void;
  signOut(): Promise<void>;
  onAccountChange(listener: (account: CloudAccount | null) => void): Unsubscribe;
  request(request: CloudRequest): Promise<CloudResponse>;
  getDeviceName(): Promise<string>;
}
