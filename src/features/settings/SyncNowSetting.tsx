// Control for syncing on request: a Sync now button (the workspace window runs the sync) and the
// state of the last sync: running, when it finished, or why it failed.

import { useEffect, useState } from 'react';
import { platformShell } from '../../adapters';
import { Button } from '../../components';
import { syncStatus, useCloudAccount, type SyncStatus } from '../sync';

const MINUTE_MS = 60 * 1000;

function timeAgo(timestamp: number, now: number): string {
  const minutes = Math.floor((now - timestamp) / MINUTE_MS);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  return `on ${new Date(timestamp).toLocaleDateString()}`;
}

function statusText(status: SyncStatus, isSignedIn: boolean, now: number): string {
  if (!isSignedIn) return 'Sign in to sync.';
  if (status.phase === 'syncing') return 'Syncing...';
  if (status.phase === 'failed') return status.message ?? 'The last sync failed.';
  return status.lastSyncedAt ? `Last synced ${timeAgo(status.lastSyncedAt, now)}.` : 'Not synced yet.';
}

// Keeps "5 minutes ago" current while the window stays open.
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30 * 1000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

export function SyncNowSetting() {
  const isSignedIn = Boolean(useCloudAccount());
  const status = syncStatus.use();
  const now = useNow();
  return (
    <div className="sync-account sync-account--stacked">
      <Button onClick={() => platformShell.requestWorkspaceSync()} disabled={!isSignedIn || status.phase === 'syncing'}>
        Sync now
      </Button>
      <p className="sync-setting__status" data-kind={status.phase === 'failed' ? 'failed' : undefined}>
        {statusText(status, isSignedIn, now)}
      </p>
    </div>
  );
}
