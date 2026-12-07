// Labeled text input with an optional hint line, used by forms across the app.

import { useId, type InputHTMLAttributes } from 'react';

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
}

export function TextField({ label, hint, id, ...inputProps }: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = `${inputId}-hint`;

  return (
    <div className="text-field">
      <label className="text-field__label" htmlFor={inputId}>{label}</label>
      <input
        id={inputId}
        className="text-field__input"
        aria-describedby={hint ? hintId : undefined}
        {...inputProps}
      />
      {hint && <p id={hintId} className="text-field__hint">{hint}</p>}
    </div>
  );
}
