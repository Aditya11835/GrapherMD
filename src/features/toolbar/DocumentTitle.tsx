// Breadcrumb in the workspace header: the active page's vault and parents, its title, and an
// unsaved-changes dot.

import { useActiveTabId, useTab } from '../document';
import type { ActiveDocumentInfo } from '../workspace';

export function DocumentTitle({ documentInfo }: { documentInfo: ActiveDocumentInfo | null }) {
  const hasUnsavedChanges = useTab(useActiveTabId() ?? '')?.hasUnsavedChanges ?? false;
  if (!documentInfo) return <div className="document-title" />;

  return (
    <div className="document-title" title={documentInfo.location}>
      {documentInfo.parentTitles.map((parentTitle, index) => (
        <span key={`${index}-${parentTitle}`} className="document-title__parent">{parentTitle}</span>
      ))}
      <h1 className="document-title__current">{documentInfo.title}</h1>
      {documentInfo.isOutsideVault && <span className="document-title__note">Outside your vaults</span>}
      {hasUnsavedChanges && <span className="document-title__unsaved" role="status" aria-label="Unsaved changes" />}
    </div>
  );
}
