/** UI.jsx - small shared components: EmptyState, WhyBanner, Stars, Field. */

export function EmptyState({ title, children }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}

/** Explains how a page connects to the topic (Discover / Track / Engage). */
export function WhyBanner({ pillar, children }) {
  return (
    <aside className="why" aria-label={`Why this matters: ${pillar}`}>
      <strong>{pillar}:</strong> {children}
    </aside>
  );
}

/** Read-only star display. */
export function Stars({ value }) {
  return (
    <span role="img" aria-label={`${value} out of 5 stars`}>
      {'★'.repeat(value)}
      {'☆'.repeat(5 - value)}
    </span>
  );
}

/** Label + control + inline error wired with aria-describedby. */
export function Field({ id, label, error, hint, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !error && <small className="muted">{hint}</small>}
      {error && (
        <small id={`${id}-err`} className="error" role="alert">
          {error}
        </small>
      )}
    </div>
  );
}
