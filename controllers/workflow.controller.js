import { scheduleState } from '../utils/renewal-schedule.js';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc.js';
import timezone from 'dayjs/plugin/timezone.js';
import Subscription from '../models/subscription.model.js';
import { sendReminderEmail } from '../utils/send-email.js';

dayjs.extend(utc);
dayjs.extend(timezone);

export async function runDailyReminders() {
  const today = dayjs().tz('Asia/Kolkata').startOf('day');
  let sent = 0;
  let failed = 0;

  await Subscription.updateMany({
    status: 'active', endDate: { $lt: today.toDate() }, renewalDate: null,
  }, { $set: { status: 'expired' } });

  for (const days of [0, 7, 5, 2, 1]) {
    const start = today.add(days, 'day');
    // Retry overdue renewal notices after downtime or an unsuccessful send.
    const range = days === 0 ? { $type: 'date', $lt: today.add(1, 'day').toDate() }
      : { $gte: start.toDate(), $lt: start.add(1, 'day').toDate() };
    const filter = { status: 'active', renewalDate: range };
    if (days === 0) filter.endDate = { $type: 'date' };
    const due = Subscription.find(filter).select('_id renewalDate').lean().cursor();

    for await (const entry of due) {
      const key = entry.renewalDate.toISOString() + '/' + days;
      const eligible = { _id: entry._id, status: 'active', renewalDate: entry.renewalDate, lastReminder: { $ne: key } };
      const lease = new Date(Date.now() + 2 * 60_000);
      const claimed = await Subscription.findOneAndUpdate({
        ...eligible,
        $or: [{ reminderLease: null }, { reminderLease: { $lte: new Date() } }],
      }, { $set: { reminderLease: lease } }, { new: true }).populate('user', 'name email').lean();

      if (!claimed) {
        // An overlapping run may still be sending. Ask QStash to retry if needed.
        if (await Subscription.exists(eligible)) failed++;
        continue;
      }
      const owner = { _id: entry._id, reminderLease: lease };
      try {
        await sendReminderEmail({
          to: claimed.user?.email,
          type: days === 0 ? 'renewal notice' : days + ' days before reminder',
          subscription: claimed,
        });
      } catch {
        await Subscription.updateOne(owner, { $unset: { reminderLease: 1 } });
        failed++;
        continue;
      }
      const completed = { lastReminder: key };
      if (days === 0) Object.assign(completed, scheduleState(claimed, today.toDate()));
      const result = await Subscription.updateOne({
        ...owner, renewalDate: entry.renewalDate, updatedAt: claimed.updatedAt,
      }, {
        $set: completed, $unset: { reminderLease: 1 },
      });
      if (result.modifiedCount) sent++;
      else failed++;
    }
  }
  return { sent, failed };
}

export async function sendDailyReminders(req, res, next) {
  try {
    const { sent, failed } = await runDailyReminders();
    return res.status(failed ? 503 : 200).json({ sent, failed });
  } catch (error) {
    next(error);
  }
}
