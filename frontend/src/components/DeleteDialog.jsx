import { useState } from 'react';
import { api } from '../api.js';
import { useToast } from '../toast.jsx';
import { Dialog } from './Dialog.jsx';

const MODES = [
  { value: 'temporary', title: 'Move to trash', text: 'Hidden from everyone. You can restore it later.' },
  { value: 'permanent', title: 'Delete permanently', text: 'Removes the event and its photos for good.' },
];

/** `modes` limits the choice; with one mode the dialog is a plain confirmation. */
export function DeleteDialog({ event, admin = false, modes = ['temporary', 'permanent'], onClose, onDeleted }) {
  const [mode, setMode] = useState(modes[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const toast = useToast();
  const permanent = admin && mode === 'permanent';
  const action = !admin ? 'Delete event' : MODES.find(({ value }) => value === mode).title;

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      const path = admin ? `/admin/events/${event.id}?mode=${mode}` : `/events/${event.id}`;
      toast((await api(path, { method: 'DELETE' })).message);
      onDeleted();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Dialog title={`Delete “${event.title}”?`} onClose={onClose}>
      {!admin && <p>It disappears from the event list. Only an admin can bring it back.</p>}
      {admin && modes.length === 1 && <p>This removes the event and its {event.media.length} photos for good. It cannot be undone.</p>}
      {admin && modes.length > 1 && (
        <fieldset className="choices">
          <legend>How should it be deleted?</legend>
          {MODES.map(({ value, title, text }) => (
            <label key={value} className="choice">
              <input type="radio" name="mode" value={value} checked={mode === value} onChange={() => setMode(value)} />
              <span><strong>{title}</strong>{text}</span>
            </label>
          ))}
        </fieldset>
      )}
      {error && <p className="message error" role="alert">{error}</p>}
      <div className="dialog-actions">
        <button type="button" className="button quiet" onClick={onClose}>Keep event</button>
        <button type="button" className={`button ${permanent || !admin ? 'danger' : ''}`} onClick={confirm} disabled={busy}>
          {busy ? 'Deleting…' : action}
        </button>
      </div>
    </Dialog>
  );
}
