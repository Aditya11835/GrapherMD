// Control for the Google account used by sync: Sign in with Google (finished in the browser), or the
// signed-in email with Sign out. Right after signing in, if Drive already holds a GrapherMD folder
// from another device, it offers to sync now or later.

import { useState } from 'react';
import { cloudAccount, platformShell } from '../../adapters';
import { Button, Dialog, DialogActions } from '../../components';
import { lookUpSyncFolder, useCloudAccount, type FoundSyncFolder } from '../sync';

type SignInState = { kind: 'idle' } | { kind: 'waiting' } | { kind: 'failed'; message: string };

function describeFoundFolder({ vaultNames }: FoundSyncFolder): string {
  const vaultList = vaultNames.length > 0 ? ` with ${vaultNames.map((name) => `"${name}"`).join(', ')}` : '';
  return `Your Google Drive already has a GrapherMD folder${vaultList}. Sync now to download those vaults to this device and upload the vaults selected here, or sync later from Settings > Sync.`;
}

function SyncFolderFoundDialog({ foundFolder, onClose }: { foundFolder: FoundSyncFolder | null; onClose: () => void }) {
  const syncNow = () => {
    onClose();
    platformShell.requestWorkspaceSync();
  };
  return (
    <Dialog isOpen={foundFolder !== null} title="Sync folder found" description={foundFolder ? describeFoundFolder(foundFolder) : undefined} onClose={onClose}>
      <DialogActions>
        <Button onClick={onClose}>Later</Button>
        <Button variant="primary" onClick={syncNow}>
          Sync now
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function SignInControls({ signInState, onSignIn }: { signInState: SignInState; onSignIn: () => void }) {
  if (signInState.kind === 'waiting') {
    return (
      <div className="sync-account">
        <p className="sync-setting__status">Finish signing in in your browser.</p>
        <Button onClick={() => cloudAccount.cancelSignIn()}>Cancel</Button>
      </div>
    );
  }
  return (
    <div className="sync-account sync-account--stacked">
      <Button variant="primary" onClick={onSignIn}>
        Sign in with Google
      </Button>
      {signInState.kind === 'failed' && <p className="sync-setting__status" data-kind="failed">{signInState.message}</p>}
    </div>
  );
}

export function SyncAccountSetting() {
  const account = useCloudAccount();
  const [signInState, setSignInState] = useState<SignInState>({ kind: 'idle' });
  const [foundFolder, setFoundFolder] = useState<FoundSyncFolder | null>(null);

  const signIn = async () => {
    setSignInState({ kind: 'waiting' });
    try {
      await cloudAccount.signIn();
      setSignInState({ kind: 'idle' });
      setFoundFolder(await lookUpSyncFolder());
    } catch (error) {
      setSignInState({ kind: 'failed', message: error instanceof Error ? error.message : 'Sign-in failed.' });
    }
  };

  return (
    <>
      {account === null && <SignInControls signInState={signInState} onSignIn={() => void signIn()} />}
      {account && (
        <div className="sync-account">
          <span className="sync-account__email" title={account.email}>{account.email}</span>
          <Button onClick={() => void cloudAccount.signOut()}>Sign out</Button>
        </div>
      )}
      <SyncFolderFoundDialog foundFolder={foundFolder} onClose={() => setFoundFolder(null)} />
    </>
  );
}
