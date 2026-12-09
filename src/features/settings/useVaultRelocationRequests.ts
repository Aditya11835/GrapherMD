// Carries out vault moves asked for in the settings window. Runs in the workspace window, whose
// vault state and open tabs the move has to update, and reports the outcome back.

import { useEffect } from 'react';
import { platformShell } from '../../adapters';
import { relocateVaults } from './relocateVaults';

async function carryOutRelocation(requestId: number, targetPath: string): Promise<void> {
  try {
    await relocateVaults(targetPath);
    platformShell.finishVaultRelocation(requestId, null);
  } catch (error) {
    platformShell.finishVaultRelocation(requestId, error instanceof Error ? error.message : 'Could not move your vaults.');
  }
}

export function useVaultRelocationRequests(): void {
  useEffect(
    () => platformShell.onVaultRelocationRequested(({ requestId, targetPath }) => void carryOutRelocation(requestId, targetPath)),
    [],
  );
}
