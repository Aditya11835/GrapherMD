// Reusable, stateless buttons: a text Button with visual variants and an icon-only IconButton
// whose label doubles as its tooltip and accessible name.

import type { ButtonHTMLAttributes } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

export function Button({ variant = 'secondary', type = 'button', className, ...buttonProps }: ButtonProps) {
  const classNames = ['button', `button--${variant}`, className].filter(Boolean).join(' ');
  return <button type={type} className={classNames} {...buttonProps} />;
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
}

export function IconButton({ label, type = 'button', className, ...buttonProps }: IconButtonProps) {
  const classNames = ['icon-button', className].filter(Boolean).join(' ');
  return <button type={type} aria-label={label} title={label} className={classNames} {...buttonProps} />;
}
