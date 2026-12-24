// An on/off switch for settings: a button with the switch role, toggled by click, Space, or Enter.

import './switch.css';

interface SwitchProps {
  label: string;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
}

export function Switch({ label, isOn, onChange }: SwitchProps) {
  return (
    <button type="button" role="switch" aria-checked={isOn} aria-label={label} className="switch" onClick={() => onChange(!isOn)}>
      <span className="switch__thumb" />
    </button>
  );
}
