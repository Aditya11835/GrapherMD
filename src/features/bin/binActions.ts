import { daysUntilPurge, type BinItem } from '../../core/bin';

const relativeTimeFormat = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function sortBinItemsNewestFirst(items: BinItem[]): BinItem[] {
  return [...items].sort((first, second) => second.deletedAt.localeCompare(first.deletedAt));
}

export function describeBinItem(item: BinItem, now: Date): string {
  const elapsedDays = Math.floor((now.getTime() - new Date(item.deletedAt).getTime()) / MS_PER_DAY);
  const deletedLabel = `deleted ${relativeTimeFormat.format(-elapsedDays, 'day')}`;
  const remainingDays = daysUntilPurge(item.deletedAt, now);
  const purgeLabel = remainingDays <= 1 ? 'removed within a day' : `removed in ${remainingDays} days`;
  const originLabel = item.kind === 'vault' ? 'Vault' : `Page in ${item.vaultName}`;
  return `${originLabel}, ${deletedLabel}, ${purgeLabel}.`;
}
