'use client';

import { useState, type FormEvent } from 'react';
import { ApiError, api } from '@/lib/api';
import { shortDomain } from '@/lib/config';
import { EMAIL_PATTERN, Field, FormDone, controlProps } from './ui/Field';

const REASONS = [
  { value: 'phishing', label: 'Phishing or credential theft' },
  { value: 'malware', label: 'Malware or unwanted downloads' },
  { value: 'spam', label: 'Spam or misleading content' },
  { value: 'adult', label: 'Adult content' },
  { value: 'copyright', label: 'Copyright infringement' },
  { value: 'other', label: 'Something else' },
];

type Values = { url: string; reason: string; detail: string; email: string };
type Errors = Partial<Record<keyof Values, string>>;

const EMPTY: Values = { url: '', reason: 'phishing', detail: '', email: '' };

function validate(values: Values): Errors {
  const errors: Errors = {};
  if (!values.url.trim()) errors.url = 'Enter the link you want to report.';
  const detail = values.detail.trim();
  if (!detail) errors.detail = 'Please describe the problem.';
  else if (detail.length < 10) errors.detail = 'A little more detail helps us act faster (10+ characters).';
  if (!values.email.trim()) errors.email = 'Enter your email.';
  else if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = 'Enter a valid email address.';
  return errors;
}

export function ReportForm() {
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const set = (key: keyof Values) => (event: { target: { value: string } }) => {
    setValues((current) => ({ ...current, [key]: event.target.value }));
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = validate(values);
    setErrors(found);
    setFormError(null);
    const first = Object.keys(found)[0];
    if (first) {
      event.currentTarget.querySelector<HTMLElement>(`#report-${first}`)?.focus();
      return;
    }

    setLoading(true);
    try {
      await api.submitReport({ ...values, url: values.url.trim(), detail: values.detail.trim(), email: values.email.trim() });
      setValues(EMPTY);
      setDone(true);
    } catch (error) {
      if (error instanceof ApiError && error.issues?.length) {
        setErrors(Object.fromEntries(error.issues.map((issue) => [issue.path, issue.message])) as Errors);
      }
      setFormError(error instanceof ApiError ? error.message : 'Could not submit your report. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <FormDone title="Report received" resetLabel="Report another link" onReset={() => setDone(false)}>
        Thank you. The destination is checked against threat feeds straight away, and a moderator reviews every
        report. Links that break our rules stop redirecting.
      </FormDone>
    );
  }

  return (
    <form className="panel" onSubmit={submit} noValidate aria-labelledby="report-title">
      <h2 id="report-title" className="panel__title">
        Report a link
      </h2>
      <p className="panel__hint">The more detail you give, the faster we can act.</p>

      <Field
        id="report-url"
        label="Shorty link"
        error={errors.url}
        hint={`The full link, or just the code after ${shortDomain}/`}
      >
        <input
          {...controlProps('report-url', errors.url)}
          className="input mono"
          value={values.url}
          onChange={set('url')}
          placeholder={`https://${shortDomain}/abc123`}
          autoComplete="off"
          spellCheck={false}
        />
      </Field>

      <Field id="report-reason" label="What is wrong with it?">
        <select {...controlProps('report-reason')} className="input select" value={values.reason} onChange={set('reason')}>
          {REASONS.map((reason) => (
            <option key={reason.value} value={reason.value}>
              {reason.label}
            </option>
          ))}
        </select>
      </Field>

      <Field
        id="report-detail"
        label="What happened"
        error={errors.detail}
        hint={`${values.detail.length}/500`}
      >
        <textarea
          {...controlProps('report-detail', errors.detail)}
          className="input textarea"
          rows={5}
          maxLength={500}
          value={values.detail}
          onChange={set('detail')}
          placeholder="What does the link do, and what did you see when you opened it?"
        />
      </Field>

      <Field
        id="report-email"
        label="Your email"
        error={errors.email}
        hint="Only used to follow up on this report. Never shared."
      >
        <input
          {...controlProps('report-email', errors.email)}
          className="input"
          type="email"
          value={values.email}
          onChange={set('email')}
          placeholder="you@example.com"
          autoComplete="email"
        />
      </Field>

      {formError && (
        <p className="form-error" role="alert">
          {formError}
        </p>
      )}

      <button type="submit" className="btn btn--primary btn--block btn--lg" aria-busy={loading} disabled={loading}>
        {loading && <span className="spinner" aria-hidden="true" />}
        {loading ? 'Submitting' : 'Submit report'}
      </button>
    </form>
  );
}
