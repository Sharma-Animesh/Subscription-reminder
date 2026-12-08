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

  // Recalculate from the original start so missed runs never shift the cadence.
  const recurring = Subscription.find({
    status: 'active', endDate: { $type: 'date' },
    $or: [{ renewalDate: { $lt: today.add(1, 'day').toDate() } }, { endDate: { $lt: today.toDate() } }],
  }).select('startDate endDate frequency status renewalDate').lean().cursor();
  for await (const item of recurring) {
    await Subscription.updateOne({
      _id: item._id, startDate: item.startDate, endDate: item.endDate,
      frequency: item.frequency, status: item.status, renewalDate: item.renewalDate,
    }, { $set: scheduleState(item, today.toDate()) });
  }

  for (const days of [7, 5, 2, 1]) {
    const start = today.add(days, 'day');
    const due = Subscription.find({
      status: 'active',
      renewalDate: { $gte: start.toDate(), $lt: start.add(1, 'day').toDate() },
    }).select('_id renewalDate').lean().cursor();

    for await (const entry of due) {
      const key = entry.renewalDate.toISOString() + '/' + days;
      const eligible = { _id: entry._id, status: 'active', renewalDate: entry.renewalDate, lastReminder: { $ne: key } };
      const lease = new Date(Date.now() + 2 * 60_000);
      const claimed = await Subscription.findOneAndUpdate({
        ...eligible,
        $or: [{ reminderLease: null }, { reminderLease: { $lte: new Date() } }],
      }, { $set: { reminderLease: lease } }).populate('user', 'name email').lean();

      if (!claimed) {
        // An overlapping run may still be sending. Ask QStash to retry if needed.
        if (await Subscription.exists(eligible)) failed++;
        continue;
      }
      const owner = { _id: entry._id, reminderLease: lease };
      try {
        await sendReminderEmail({
          to: claimed.user?.email,
          type: days + ' days before reminder',
          subscription: claimed,
        });
      } catch {
        await Subscription.updateOne(owner, { $unset: { reminderLease: 1 } });
        failed++;
        continue;
      }
      const result = await Subscription.updateOne(owner, {
        $set: { lastReminder: key }, $unset: { reminderLease: 1 },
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
