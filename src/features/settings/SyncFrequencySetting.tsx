// Control for the auto-sync setting: Manual only, or every hour, 6 hours, 12 hours, or day.

import { syncFrequency, type SyncFrequency } from '../sync';
import { SegmentedChoice, type SegmentedOption } from './SegmentedChoice';

const FREQUENCY_OPTIONS: readonly SegmentedOption<SyncFrequency>[] = [
  { choice: 'manual', label: 'Manual only' },
  { choice: 'hourly', label: '1 hour' },
  { choice: 'every-6-hours', label: '6 hours' },
  { choice: 'every-12-hours', label: '12 hours' },
  { choice: 'daily', label: 'Day' },
];

export function SyncFrequencySetting() {
  return <SegmentedChoice label="Auto-sync" options={FREQUENCY_OPTIONS} selectedChoice={syncFrequency.use()} onSelect={syncFrequency.set} />;
}
