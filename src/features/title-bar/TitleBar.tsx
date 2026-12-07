import { TabStrip } from './TabStrip';
import { useWindowChrome } from './useWindowChrome';
import './title-bar.css';

// Replaces the system title bar: the empty areas drag the window, and the native window buttons
// are drawn over the reserved space on the right (or the left on macOS).
export function TitleBar() {
  useWindowChrome();
  return (
    <header className="title-bar">
      <div className="title-bar__lead" />
      <TabStrip />
      <div className="title-bar__spacer" />
    </header>
  );
}
