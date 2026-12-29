import { DateTime } from 'luxon';

export const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

const offsetOf = (zone) => DateTime.now().setZone(zone).toFormat('ZZ');

/** All zones for a picker, always including `current`, since browsers list only one alias per zone. */
export const zoneOptions = (current) =>
  [...new Set([...Intl.supportedValuesOf('timeZone'), 'UTC', current])]
    .sort()
    .map((zone) => ({ zone, label: `${zone.replaceAll('_', ' ')} (UTC${offsetOf(zone)})` }));

const inZone = (utc, zone) => DateTime.fromISO(utc, { zone }).setLocale('en-GB');

export const formatDateTime = (utc, zone) => inZone(utc, zone).toFormat('d LLL yyyy, h:mm a');
export const formatTime = (utc, zone) => inZone(utc, zone).toFormat('h:mm a');

export const dayParts = (utc, zone) => {
  const date = inZone(utc, zone);
  const days = Math.round(date.startOf('day').diff(DateTime.now().setZone(zone).startOf('day'), 'days').days);
  return {
    key: date.toISODate(),
    day: date.toFormat('d'),
    month: date.toFormat('LLLL yyyy'),
    weekday: { 0: 'Today', '-1': 'Yesterday', 1: 'Tomorrow' }[days] ?? date.toFormat('cccc'),
  };
};

/** Reads date and time inputs as a wall-clock time in `zone`. */
export const readWallTime = (date, time, zone) => {
  const value = `${date}T${time}`;
  const parsed = DateTime.fromISO(value, { zone });
  if (!parsed.isValid || parsed.toFormat("yyyy-MM-dd'T'HH:mm") !== value) return null;
  return { isPast: parsed <= DateTime.now(), relative: parsed.toRelative({ locale: 'en' }) };
};
