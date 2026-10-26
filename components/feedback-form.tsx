'use client';

import { useState, type FormEvent } from 'react';

const recipient = 'varunnarayanc2005@gmail.com';
function gmailDraft(body = '') {
  return `https://mail.google.com/mail/?${new URLSearchParams({ view: 'cm', fs: '1', to: recipient, su: 'CollegeRadar feedback', body }).toString()}`;
}

export default function FeedbackForm() {
  const [draftUrl, setDraftUrl] = useState<string | null>(null);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get('name') || '').trim();
    const email = String(fields.get('email') || '').trim();
    const message = String(fields.get('message') || '').trim();
    const body = [`Name: ${name || 'Not provided'}`, `Reply-to email: ${email || 'Not provided'}`, '', message].join('\n');
    const url = gmailDraft(body);
    setDraftUrl(url);
    window.open(url, '_blank', 'noopener,noreferrer');
  }
  return <section id="feedback" className="feedback-section" aria-labelledby="feedback-heading">
    <div className="feedback-copy"><h2 id="feedback-heading">Help shape CollegeRadar.</h2><p>Something missing? Found a mistake? Tell us what would make your college search easier.</p><a href={gmailDraft()} target="_blank" rel="noopener noreferrer" aria-label={`Email ${recipient} in Gmail (opens in a new tab)`}>Email us directly in Gmail</a></div>
    <form onSubmit={submit} onChange={() => setDraftUrl(null)} className="feedback-form">
      <div className="feedback-fields"><label>Your name <span>(optional)</span><input name="name" autoComplete="name" maxLength={100} /></label><label>Email <span>(optional, for a reply)</span><input name="email" type="email" autoComplete="email" maxLength={254} /></label></div>
      <label>Your feedback<textarea name="message" placeholder="Share an idea, report an issue, or tell us what you think…" required minLength={10} maxLength={5000} rows={5} /></label>
      <p className="feedback-privacy">Opens Gmail in a new tab with your feedback filled in. Sign in if needed, then review and press Send.</p>
      <button type="submit" className="button">Open Gmail draft</button>
      {draftUrl && <p className="feedback-result" role="status">Nothing has been sent yet. If a new tab did not open, <a href={draftUrl} target="_blank" rel="noopener noreferrer">open your Gmail draft here</a>. Your text stays here.</p>}
    </form>
  </section>;
}
