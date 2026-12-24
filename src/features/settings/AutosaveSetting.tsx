// Control for the autosave setting: a switch that turns saving after a pause in typing on or off.

import { Switch } from '../../components';
import { setAutosaveEnabled, useAutosaveEnabled } from '../editor';

export function AutosaveSetting() {
  const isEnabled = useAutosaveEnabled();
  return <Switch label="Autosave" isOn={isEnabled} onChange={setAutosaveEnabled} />;
}
