import { DateTime, IANAZone } from 'luxon';

const WALL_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const WITH_OFFSET = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;

export const isTimezone = (value) => IANAZone.isValidZone(value);

/**
 * Turns the submitted publish time into an instant.
 * "2026-12-30T18:30" is read as a wall-clock time in `zone`; a value carrying
 * Z or an offset is already an instant and `zone` does not affect it.
 */
export const parsePublishAt = (value, zone) => {
  const isWallTime = WALL_TIME.test(value);
  if (!isWallTime && !WITH_OFFSET.test(value)) {
    return { error: 'Use the format YYYY-MM-DDTHH:mm, for example 2026-12-30T18:30.' };
  }
  const parsed = DateTime.fromISO(value, { zone });
  if (!parsed.isValid) return { error: 'This date or time does not exist.' };
  // Clocks skip an hour when daylight saving starts; Luxon would silently shift such a time.
  if (isWallTime && parsed.toFormat("yyyy-MM-dd'T'HH:mm") !== value) {
    return { error: `This time does not exist in ${zone} because clocks change then.` };
  }
  if (parsed.year < 2000 || parsed.year > 2100) return { error: 'The year must be between 2000 and 2100.' };
  return { date: parsed.toJSDate() };
};

/** The same instant, as UTC and as seen on a clock in `zone`. */
export const describeInstant = (date, zone) => {
  const local = DateTime.fromJSDate(date, { zone });
  return {
    utc: date.toISOString(),
    local: local.toISO({ suppressMilliseconds: true }),
    display: local.setLocale('en-GB').toFormat('d LLL yyyy, h:mm a'),
    timezone: zone,
  };
};
