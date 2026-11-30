import Link from 'next/link';
import type { ReactNode } from 'react';
import { CheckIcon } from './icons';

/** Label, control, and either a hint or an error, wired up for screen readers. */
export function Field({
  id,
  label,
  optional,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  optional?: boolean;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <label htmlFor={id} className="field__label">
        {label}
        {optional && <span className="field__opt">Optional</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-msg`} className="field__error">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-msg`} className="field__hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Props that connect a control to its `Field` message. */
export function controlProps(id: string, error?: string) {
  return { id, name: id, 'aria-invalid': error ? true : undefined, 'aria-describedby': `${id}-msg` } as const;
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Confirmation shown in place of a form once it has been submitted. */
export function FormDone({ title, children, onReset, resetLabel }: { title: string; children: ReactNode; onReset: () => void; resetLabel: string }) {
  return (
    <div className="panel done" role="status">
      <span className="done__mark" aria-hidden="true">
        <CheckIcon size={20} />
      </span>
      <h2 className="panel__title">{title}</h2>
      <p className="panel__hint">{children}</p>
      <div className="done__actions">
        <button type="button" className="btn" onClick={onReset}>
          {resetLabel}
        </button>
        <Link className="btn btn--primary" href="/">
          Back to home
        </Link>
      </div>
    </div>
  );
}
