export function Status({ value }) {
  return <span className={`status ${value}`}>{value === 'published' ? 'Published' : 'Not published'}</span>;
}

export function Pager({ pagination: { page, pages }, onChange }) {
  if (pages <= 1) return null;
  return (
    <nav className="pager" aria-label="Pages">
      <button type="button" className="button quiet" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span>Page {page} of {pages}</span>
      <button type="button" className="button quiet" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
    </nav>
  );
}

/** Loading and error states for a list; renders children once there is data. */
export function Loaded({ query, children }) {
  const { data, error, reload } = query;
  return (
    <>
      {error && (
        <div className="message error" role="alert">
          {error.message}
          <button type="button" className="link" onClick={reload}>Try again</button>
        </div>
      )}
      {data && children(data)}
      {!data && !error && <p className="loading" role="status">Loading…</p>}
    </>
  );
}

export function Field({ label, hint, error, id, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
      {children}
      {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

export const describe = (id, { hint, error }) => ({
  id,
  'aria-invalid': Boolean(error),
  'aria-describedby': [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined,
});
