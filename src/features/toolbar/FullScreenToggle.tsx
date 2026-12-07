import { useEffect, useState } from 'react';
import { platformShell } from '../../adapters';
import { ExpandIcon, IconButton, ShrinkIcon } from '../../components';

export function FullScreenToggle() {
  const [isFullScreen, setIsFullScreen] = useState(false);
  useEffect(() => platformShell.onFullScreenChange(setIsFullScreen), []);

  const toggleFullScreen = async () => setIsFullScreen(await platformShell.toggleFullScreen());

  return (
    <IconButton label={isFullScreen ? 'Exit full screen (F11)' : 'Full screen (F11)'} onClick={() => void toggleFullScreen()}>
      {isFullScreen ? <ShrinkIcon /> : <ExpandIcon />}
    </IconButton>
  );
}
