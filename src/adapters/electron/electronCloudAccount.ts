// CloudAccountAdapter for the desktop app: sign-in, tokens, and Drive requests all run in the main
// process behind the preload bridge.

import type { CloudAccountAdapter } from '../CloudAccount';
import { callDesktopApi, getDesktopApi } from './getDesktopApi';

const bridge = () => getDesktopApi().cloudAccount;

export const electronCloudAccount: CloudAccountAdapter = {
  getAccount: () => callDesktopApi(() => bridge().getAccount()),
  signIn: () => callDesktopApi(() => bridge().signIn()),
  cancelSignIn: () => bridge().cancelSignIn(),
  signOut: () => callDesktopApi(() => bridge().signOut()),
  onAccountChange: (listener) => bridge().onAccountChange(listener),
  request: (request) => callDesktopApi(() => bridge().request(request)),
  getDeviceName: () => callDesktopApi(() => bridge().getDeviceName()),
};
