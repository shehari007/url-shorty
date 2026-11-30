'use client';

import { useState, type FormEvent } from 'react';
import { ApiError, api } from '@/lib/api';
import { EMAIL_PATTERN, Field, FormDone, controlProps } from './ui/Field';

type Values = { fullname: string; email: string; subject: string; message: string; website: string };
type Errors = Partial<Record<keyof Values, string>>;

const EMPTY: Values = { fullname: '', email: '', subject: '', message: '', website: '' };

function validate(values: Values): Errors {
  const errors: Errors = {};
  const name = values.fullname.trim();
  if (!name) errors.fullname = 'Enter your name.';
  else if (name.length < 2) errors.fullname = 'That name looks a little short.';
  if (!values.email.trim()) errors.email = 'Enter your email.';
  else if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = 'Enter a valid email address.';
  const message = values.message.trim();
  if (!message) errors.message = 'Write your message.';
  else if (message.length < 10) errors.message = 'Please write at least 10 characters.';
  return errors;
}

export function ContactForm() {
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
      event.currentTarget.querySelector<HTMLElement>(`#contact-${first}`)?.focus();
      return;
    }

    setLoading(true);
    try {
      await api.submitContact({
        fullname: values.fullname.trim(),
        email: values.email.trim(),
        subject: values.subject.trim() || undefined,
        message: values.message.trim(),
        website: values.website || undefined,
      });
      setValues(EMPTY);
      setDone(true);
    } catch (error) {
      if (error instanceof ApiError && error.issues?.length) {
        setErrors(Object.fromEntries(error.issues.map((issue) => [issue.path, issue.message])) as Errors);
      }
      setFormError(error instanceof ApiError ? error.message : 'Could not send your message. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <FormDone title="Message sent" resetLabel="Send another" onReset={() => setDone(false)}>
        Thanks for getting in touch. We read everything and usually reply within a couple of working days.
      </FormDone>
    );
  }

  return (
    <form className="panel" onSubmit={submit} noValidate aria-labelledby="contact-title">
      <h2 id="contact-title" className="panel__title">
        Send a message
      </h2>
      <p className="panel__hint">We reply to the address you give here.</p>

      {/* Honeypot: hidden from people, irresistible to bots. */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="contact-website">Website</label>
        <input id="contact-website" tabIndex={-1} autoComplete="off" value={values.website} onChange={set('website')} />
      </div>

      <div className="field-row">
        <Field id="contact-fullname" label="Name" error={errors.fullname}>
          <input
            {...controlProps('contact-fullname', errors.fullname)}
            className="input"
            maxLength={100}
            value={values.fullname}
            onChange={set('fullname')}
            autoComplete="name"
          />
        </Field>

        <Field id="contact-email" label="Email" error={errors.email}>
          <input
            {...controlProps('contact-email', errors.email)}
            className="input"
            type="email"
            value={values.email}
            onChange={set('email')}
            placeholder="you@example.com"
            autoComplete="email"
          />
        </Field>
      </div>

      <Field id="contact-subject" label="Subject" optional>
        <input
          {...controlProps('contact-subject')}
          className="input"
          maxLength={150}
          value={values.subject}
          onChange={set('subject')}
          placeholder="What is this about?"
        />
      </Field>

      <Field id="contact-message" label="Message" error={errors.message} hint={`${values.message.length}/2000`}>
        <textarea
          {...controlProps('contact-message', errors.message)}
          className="input textarea"
          rows={6}
          maxLength={2000}
          value={values.message}
          onChange={set('message')}
          placeholder="Questions, bug reports, feature ideas and partnership enquiries are all welcome."
        />
      </Field>

      {formError && (
        <p className="form-error" role="alert">
          {formError}
        </p>
      )}

      <button type="submit" className="btn btn--primary btn--block btn--lg" aria-busy={loading} disabled={loading}>
        {loading && <span className="spinner" aria-hidden="true" />}
        {loading ? 'Sending' : 'Send message'}
      </button>
    </form>
  );
}
