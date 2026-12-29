import { useDeferredValue, useState } from 'react';
import { useSearchParams } from 'react-router';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { PATH_SEPARATOR } from '../categories.js';
import { DeleteDialog } from '../components/DeleteDialog.jsx';
import { Photos } from '../components/Photos.jsx';
import { Loaded, Pager, Status } from '../components/ui.jsx';
import { formatDateTime } from '../time.js';
import { useToast } from '../toast.jsx';
import { useApi } from '../useApi.js';

const FILTERS = [
  ['all', 'All'],
  ['published', 'Published'],
  ['not_published', 'Not published'],
  ['trash', 'Trash'],
];

const EMPTY = {
  all: 'No events have been added yet.',
  published: 'No event has reached its publish time yet.',
  not_published: 'Nothing is waiting for its publish time.',
  trash: 'The trash is empty.',
};

const totalSize = (media) => {
  const kb = media.reduce((sum, { size }) => sum + size, 0) / 1024;
  return kb < 1024 ? `${Math.max(1, Math.round(kb))} KB` : `${(kb / 1024).toFixed(1)} MB`;
};

export function AdminEvents() {
  const { user } = useAuth();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState(null);
  const status = EMPTY[params.get('status')] ? params.get('status') : 'all';
  const inTrash = status === 'trash';

  const query = useApi(`/admin/events?${new URLSearchParams({
    status, page, search: useDeferredValue(search), timezone: user.timezone,
  })}`, { live: true });

  const restore = async (event) => {
    try {
      toast((await api(`/admin/events/${event.id}/restore`, { method: 'POST' })).message);
      query.reload();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <>
      <div className="page-head">
        <h1>Manage events</h1>
        <input className="search" type="search" placeholder="Search by title" aria-label="Search events by title" maxLength={150} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
      </div>
      <div className="filters" role="group" aria-label="Filter by status">
        {FILTERS.map(([value, label]) => (
          <button key={value} type="button" aria-pressed={status === value} onClick={() => { setParams({ status: value }); setPage(1); }}>
            {label}{query.data && <span>{query.data.counts[value]}</span>}
          </button>
        ))}
      </div>
      <Loaded query={query}>
        {({ events, pagination, timezone }) => (
          <>
            {events.length ? (
              <div className="table-wrap" aria-busy={query.pending}>
                <table>
                  <thead>
                    <tr><th>Event</th><th>User</th><th>Media</th><th>Publish time</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr>
                  </thead>
                  <tbody>
                    {events.map((event) => (
                      <tr key={event.id}>
                        <td className="cell-event" data-label="Event">
                          <strong>{event.title}</strong>
                          <small>{event.category.path.join(PATH_SEPARATOR)}</small>
                          <p>{event.description}</p>
                        </td>
                        <td data-label="User">{event.user.name}<small>@{event.user.username}</small><small>{event.user.email}</small></td>
                        <td data-label="Media">
                          <div className="cell-media">
                            <Photos event={event} size="small" />
                            <small>{event.media.length} {event.media.length === 1 ? 'photo' : 'photos'}<br />{totalSize(event.media)}</small>
                          </div>
                        </td>
                        <td data-label="Publish time" className="cell-time">
                          {formatDateTime(event.publishAt.utc, timezone)}
                          <AuthorTime event={event} timezone={timezone} />
                        </td>
                        <td data-label="Status">
                          <Status value={event.status} />
                          {event.deletedAt && <small>Deleted {formatDateTime(event.deletedAt, timezone)}</small>}
                        </td>
                        <td className="cell-actions">
                          {inTrash && <button type="button" className="link" onClick={() => restore(event)} aria-label={`Restore ${event.title}`}>Restore</button>}
                          <button type="button" className="link danger-text" onClick={() => setDeleting(event)} aria-label={`Delete ${event.title}${inTrash ? ' permanently' : ''}`}>
                            {inTrash ? 'Delete permanently' : 'Delete'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty"><h2>{search ? `No events match “${search}”` : EMPTY[status]}</h2></div>
            )}
            <Pager pagination={pagination} onChange={setPage} />
          </>
        )}
      </Loaded>
      {deleting && (
        <DeleteDialog
          admin
          event={deleting}
          modes={deleting.deletedAt ? ['permanent'] : undefined}
          onClose={() => setDeleting(null)}
          onDeleted={() => { setDeleting(null); setPage(1); query.reload(); }}
        />
      )}
    </>
  );
}

/** The time as its author scheduled it, when that reads differently from the admin's own clock. */
function AuthorTime({ event: { publishAt, authorTimezone }, timezone }) {
  const time = formatDateTime(publishAt.utc, authorTimezone);
  if (time === formatDateTime(publishAt.utc, timezone)) return null;
  return <small>{time} in {authorTimezone.replaceAll('_', ' ')}</small>;
}
