// Presentation helpers for the Bin list: newest-first ordering and the "deleted ... ago" description.

import { daysUntilPurge, type BinItem, type PageBinItem } from '../../core/bin';

const relativeTimeFormat = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function sortBinItemsNewestFirst(items: BinItem[]): BinItem[] {
  return [...items].sort((first, second) => second.deletedAt.localeCompare(first.deletedAt));
}

// Pages can share a title, so the description names where the page lived.
function describePageOrigin(item: PageBinItem): string {
  const vaultLabel = `Page in ${item.vaultName}`;
  return item.parentTitles.length > 0 ? `${vaultLabel} under ${item.parentTitles.join(' / ')}` : vaultLabel;
}

export function describeBinItem(item: BinItem, now: Date): string {
  const elapsedDays = Math.floor((now.getTime() - new Date(item.deletedAt).getTime()) / MS_PER_DAY);
  const deletedLabel = `deleted ${relativeTimeFormat.format(-elapsedDays, 'day')}`;
  const remainingDays = daysUntilPurge(item.deletedAt, now);
  const purgeLabel = remainingDays <= 1 ? 'removed within a day' : `removed in ${remainingDays} days`;
  const originLabel = item.kind === 'vault' ? 'Vault' : describePageOrigin(item);
  return `${originLabel}, ${deletedLabel}, ${purgeLabel}.`;
}
