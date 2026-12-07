// "Linked from" panel shown under a page, listing every page in any vault that links to it.

import { PageIcon } from '../../components';
import { locatePage, usePagesByVaultId, type VaultPage } from '../vault';
import { backlinkSourcesOf, useLinkIndex } from './linkIndexStore';
import './page-links.css';

interface BacklinksPanelProps {
  filePath: string;
  onOpenPage: (page: VaultPage) => void;
}

interface Backlink {
  page: VaultPage;
  vaultName: string;
}

const titleCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export function BacklinksPanel({ filePath, onOpenPage }: BacklinksPanelProps) {
  const linkIndex = useLinkIndex();
  // Subscribed so titles and locations refresh when pages change.
  usePagesByVaultId();
  const backlinks: Backlink[] = backlinkSourcesOf(linkIndex, filePath)
    .map(locatePage)
    .filter((entry) => entry !== null)
    .map(({ page, vault }) => ({ page, vaultName: vault.name }))
    .sort((first, second) => titleCollator.compare(first.page.title, second.page.title));

  if (backlinks.length === 0) return null;
  const homeVaultName = locatePage(filePath)?.vault.name;

  return (
    <aside className="backlinks" aria-label="Pages that link here" contentEditable={false}>
      <h2 className="backlinks__heading">Linked from {backlinks.length === 1 ? '1 page' : `${backlinks.length} pages`}</h2>
      <ul className="backlinks__list">
        {backlinks.map(({ page, vaultName }) => (
          <li key={page.path}>
            <button type="button" className="backlinks__link" onClick={() => onOpenPage(page)}>
              <PageIcon />
              <span className="backlinks__title">{page.title}</span>
              {vaultName !== homeVaultName && <span className="backlinks__vault">{vaultName}</span>}
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}
