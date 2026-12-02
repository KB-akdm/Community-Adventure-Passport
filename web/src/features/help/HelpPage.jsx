/** HelpPage.jsx - help center: user guide, FAQ list, and tour replay. */
import { faq } from '../../lib/helpAssistant';
import PageHeader from '../../components/PageHeader';

export default function HelpPage() {
  return (
    <>
      <PageHeader icon="help" title="Help center" tone="green">
        Quick answers, a how-to guide and a friendly assistant (tap the ? button).
      </PageHeader>
      <section className="card">
        <h2>User guide</h2>
        <ol>
          <li><strong>Discover:</strong> open Explore, search or filter, then pick a place to see hours, cost and accessibility.</li>
          <li><strong>Track:</strong> on a place page, fill the check-in form. View stamps, badges and your journal on Passport.</li>
          <li><strong>Engage:</strong> on Community, join challenges, RSVP to events and suggest new places.</li>
          <li><strong>Report:</strong> on Reports, choose dates, categories and sections, then download CSV or print.</li>
          <li><strong>Offline:</strong> everything works without internet. Changes sync later (see the chip at the top).</li>
        </ol>
        <button className="btn" onClick={() => window.dispatchEvent(new Event('replay-tour'))}>
          Replay the welcome tour
        </button>
      </section>
      <section className="card">
        <h2>Frequently asked questions</h2>
        {faq.map((f) => (
          <details key={f.q}>
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </section>
    </>
  );
}
