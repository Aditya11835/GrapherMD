// The signed-in Google account as this window knows it: undefined while it is being read, null when
// signed out. Follows sign-in and sign-out from any window.

import { useSyncExternalStore } from 'react';
import { cloudAccount, type CloudAccount } from '../../adapters';
import { createStore } from '../../core/createStore';

const accountStore = createStore<{ account: CloudAccount | null | undefined }>({ account: undefined });
let isFollowingAccount = false;

function followAccount(): void {
  if (isFollowingAccount) return;
  isFollowingAccount = true;
  cloudAccount.onAccountChange((account) => accountStore.setState({ account }));
  void cloudAccount
    .getAccount()
    .then((account) => accountStore.setState({ account }))
    .catch(() => accountStore.setState({ account: null }));
}

const subscribe = (listener: () => void) => {
  followAccount();
  return accountStore.subscribe(listener);
};
const selectAccount = () => accountStore.getState().account;

export function useCloudAccount(): CloudAccount | null | undefined {
  return useSyncExternalStore(subscribe, selectAccount);
}
