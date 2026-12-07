// Public API of the document feature: the open tabs and their state.

export {
  activateTab,
  activeTab,
  closeTabs,
  findTab,
  findTabByPath,
  moveTabToFile,
  openTab,
  reloadTab,
  remapTabPaths,
  setTabTitles,
  setTabUnsaved,
  showNoTab,
  tabsStore,
  type DocumentTab,
} from './tabsStore';
export { useActiveFilePath, useActiveTabId, useTab, useTabs } from './tabHooks';
