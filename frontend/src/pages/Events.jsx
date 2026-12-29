import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth.jsx';
import { PATH_SEPARATOR } from '../categories.js';
import { DeleteDialog } from '../components/DeleteDialog.jsx';
import { Photos } from '../components/Photos.jsx';
import { Loaded, Pager, Status } from '../components/ui.jsx';
import { dayParts, formatTime } from '../time.js';
import { useApi } from '../useApi.js';

const groupByDay = ({ events, timezone }) => {
  const days = new Map();
  for (const event of events) {
    const parts = dayParts(event.publishAt.utc, timezone);
    if (!days.has(parts.key)) days.set(parts.key, { ...parts, events: [] });
    days.get(parts.key).events.push(event);
  }
  return [...days.values()];
};

/** The public list, or with `mine` everything the user has added, published or not. */
export function Events({ mine = false }) {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState(null);
  const query = useApi(`${mine ? '/events/mine' : '/events'}?page=${page}&timezone=${encodeURIComponent(user.timezone)}`, { live: true });
  const days = useMemo(() => (query.data ? groupByDay(query.data) : []), [query.data]);

  return (
    <>
      <div className="page-head">
        <h1>{mine ? 'My events' : 'Events'}</h1>
        <Link to="/new" className="button">Add event</Link>
      </div>
      <Loaded query={query}>
        {({ pagination, timezone }) => (
          <>
            {!days.length && (
              <div className="empty">
                <h2>{mine ? 'You have not added any events' : 'No events published yet'}</h2>
                <p>{mine ? 'Add one and choose when it goes live.' : 'Events appear here as soon as their publish time passes.'}</p>
              </div>
            )}
            <div className="agenda" aria-busy={query.pending}>
              {days.map((day) => (
                <section key={day.key} className="day" aria-label={`${day.weekday}, ${day.day} ${day.month}`}>
                  <div className="day-date" aria-hidden="true">
                    <span className="day-number">{day.day}</span>
                    <span><strong>{day.weekday}</strong>{day.month}</span>
                  </div>
                  <ul>
                    {day.events.map((event) => (
                      <li key={event.id} className="event">
                        <Photos event={event} />
                        <div className="event-text">
                          <p className="event-time">
                            <time dateTime={event.publishAt.utc}>{formatTime(event.publishAt.utc, timezone)}</time>
                            {mine && <Status value={event.status} />}
                          </p>
                          <h2>{event.title}</h2>
                          <p className="event-description">{event.description}</p>
                          <p className="event-meta">
                            <span>{event.category.path.join(PATH_SEPARATOR)}</span>
                            {!mine && <span>Added by {event.user.name}</span>}
                          </p>
                          {event.user.id === user.id && (
                            <button type="button" className="link danger-text" onClick={() => setDeleting(event)} aria-label={`Delete ${event.title}`}>
                              Delete
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
            <Pager pagination={pagination} onChange={setPage} />
          </>
        )}
      </Loaded>
      {deleting && (
        <DeleteDialog
          event={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={() => { setDeleting(null); setPage(1); query.reload(); }}
        />
      )}
    </>
  );
}
