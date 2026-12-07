// The strip of page tabs in the title bar: activate, close (button or middle-click), unsaved dot,
// location hints for repeated titles, and sideways wheel scrolling.

import { useEffect, useRef, type MouseEvent, type WheelEvent } from 'react';
import { CloseIcon } from '../../components';
import { activateTab, useActiveTabId, useTabs, type DocumentTab } from '../document';
import { requestCloseTab } from '../unsaved-guard';
import { usePagesByVaultId } from '../vault';
import { tabHintsFor } from './tabHints';

interface TabItemProps {
  tab: DocumentTab;
  hint: string | undefined;
  isActive: boolean;
}

function TabItem({ tab, hint, isActive }: TabItemProps) {
  const closeTab = (event: MouseEvent) => {
    event.stopPropagation();
    void requestCloseTab(tab.id);
  };

  return (
    <div
      role="tab"
      aria-selected={isActive}
      tabIndex={isActive ? 0 : -1}
      className="title-tab"
      data-unsaved={tab.hasUnsavedChanges}
      title={tab.filePath}
      // Middle-click closes, as in browsers; preventing mousedown stops Linux auto-scroll.
      onMouseDown={(event) => event.button === 1 && event.preventDefault()}
      onAuxClick={(event) => event.button === 1 && closeTab(event)}
      onClick={() => activateTab(tab.id)}
    >
      <span className="title-tab__label">{tab.title}</span>
      {hint && <span className="title-tab__hint">{hint}</span>}
      <button
        type="button"
        className="title-tab__close"
        aria-label={tab.hasUnsavedChanges ? `Close ${tab.title} (unsaved changes)` : `Close ${tab.title}`}
        tabIndex={-1}
        onClick={closeTab}
      >
        <span className="title-tab__unsaved-dot" aria-hidden="true" />
        <CloseIcon />
      </button>
    </div>
  );
}

export function TabStrip() {
  const tabs = useTabs();
  const activeTabId = useActiveTabId();
  // Hints depend on page locations, so they refresh when listings change.
  usePagesByVaultId();
  const stripRef = useRef<HTMLDivElement>(null);
  const hints = tabHintsFor(tabs);

  useEffect(() => {
    stripRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [activeTabId, tabs.length]);

  // A plain mouse wheel scrolls the strip sideways when tabs overflow.
  const scrollSideways = (event: WheelEvent<HTMLDivElement>) => {
    if (event.deltaY === 0 || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    event.currentTarget.scrollLeft += event.deltaY;
  };

  return (
    <div ref={stripRef} className="tab-strip" role="tablist" aria-label="Open pages" onWheel={scrollSideways}>
      {tabs.map((tab) => (
        <TabItem key={tab.id} tab={tab} hint={hints.get(tab.id)} isActive={tab.id === activeTabId} />
      ))}
    </div>
  );
}
