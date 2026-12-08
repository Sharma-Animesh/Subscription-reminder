import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc.js';
import timezone from 'dayjs/plugin/timezone.js';

dayjs.extend(utc);
dayjs.extend(timezone);

const periods = { daily: 'day', weekly: 'week', monthly: 'month', yearly: 'year' };
const localDay = value => dayjs(value).tz('Asia/Kolkata').startOf('day');

export function scheduleState(subscription, now = new Date()) {
  const start = localDay(subscription.startDate);
  const end = localDay(subscription.endDate);
  const today = localDay(now);
  const unit = periods[subscription.frequency];
  const status = subscription.status === 'cancelled' ? 'cancelled' : end.isBefore(today) ? 'expired' : 'active';
  if (status !== 'active' || !unit) return { renewalDate: null, status };
  let count = Math.max(1, today.diff(start, unit));
  let next = start.add(count, unit);
  if (!next.isAfter(today)) next = start.add(++count, unit);
  return { renewalDate: next.isAfter(end) ? null : next.toDate(), status };
}
