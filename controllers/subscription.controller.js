import { scheduleState } from '../utils/renewal-schedule.js';
import Subscription from '../models/subscription.model.js'

export const createSubscription = async (req, res, next) => {
  try {
    const subscription = await Subscription.create({
      ...req.body,
      user: req.user._id,
      lastReminder: undefined,
      reminderLease: undefined,
    });

    res.status(201).json({ success: true, data: { subscription } });
  } catch (e) {
    next(e);
  }
}

export const getUserSubscriptions = async (req, res, next) => {
  try {
    // Check if the user is the same as the one in the token
    if(req.user.id !== req.params.id) {
      const error = new Error('You are not the owner of this account');
      error.statusCode = 403;
      throw error;
    }

    const subscriptions = await Subscription.find({ user: req.params.id }).lean();
    for (const item of subscriptions) {
      if (item.endDate) Object.assign(item, scheduleState(item));
    }

    res.status(200).json({ success: true, data: subscriptions });
  } catch (e) {
    next(e);
  }
}


export async function updateSubscription(req, res, next) {
  try {
    const subscription = await Subscription.findOne({ _id: req.params.id, user: req.user._id });
    if (!subscription) return res.status(404).json({ error: 'Subscription not found' });

    const fields = ['name', 'price', 'currency', 'frequency', 'category', 'paymentMethod', 'startDate', 'renewalDate', 'endDate'];
    for (const field of fields) {
      if (Object.hasOwn(req.body, field)) subscription.set(field, req.body[field]);
    }
    if (subscription.status === 'expired' && subscription.renewalDate > new Date()) subscription.status = 'active';
    await subscription.save();
    res.json({ success: true, data: { subscription } });
  } catch (error) {
    next(error);
  }
}

export async function deleteSubscription(req, res, next) {
  try {
    const subscription = await Subscription.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!subscription) return res.status(404).json({ error: 'Subscription not found' });
    res.json({ success: true, data: { id: subscription.id } });
  } catch (error) {
    next(error);
  }
}
