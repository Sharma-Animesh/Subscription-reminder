import { scheduleState } from '../utils/renewal-schedule.js';
import mongoose from 'mongoose';

const subscriptionSchema = new mongoose.Schema({
  lastReminder: { type: String, select: false },
  reminderLease: { type: Date, select: false },
  name: {
    type: String,
    required: [true, 'Subscription name is required'],
    trim: true,
    minLength: 2,
    maxLength: 100,
  },
  price: {
    type: Number,
    required: [true, 'Subscription price is required'],
    min: [0, 'Price must be greater than 0']
  },
  currency: {
    type: String,
    enum: ['USD', 'EUR', 'GBP', 'INR'],
    default: 'USD'
  },
  frequency: {
    type: String,
    required: function () { return Boolean(this.endDate); },
    enum: ['daily', 'weekly', 'monthly', 'yearly'],
  },
  category: {
    type: String,
    enum: ['sports', 'news', 'entertainment', 'lifestyle', 'technology', 'finance', 'politics', 'other'],
    required: true,
  },
  paymentMethod: {
    type: String,
    required: true,
    trim: true,
  },
  status: {
    type: String,
    enum: ['active', 'cancelled', 'expired'],
    default: 'active'
  },
  startDate: {
    type: Date,
    required: true,
  },
  endDate: {
    type: Date,
    validate: {
      validator: function (value) { return value && value >= this.startDate; },
      message: 'End date must be on or after the start date',
    },
  },
  renewalAnchor: Date,
  renewalDate: {
    type: Date,
    validate: {
      validator: function (value) {
        return value == null || (value > this.startDate && (!this.endDate || value <= this.endDate));
      },
      message: 'Renewal must fall after the start date and within the subscription period',
    }
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  }
}, { timestamps: true });

subscriptionSchema.index({ status: 1, renewalDate: 1 });


subscriptionSchema.pre('validate', function () {
  if (!this.endDate || !this.startDate) return;
  if (this.isModified('renewalDate') && this.renewalDate) {
    this.renewalAnchor = this.renewalDate;
    if (this.status !== 'cancelled') this.status = 'active';
  } else if (this.isNew || ['startDate', 'endDate', 'frequency'].some(field => this.isModified(field))) {
    if (this.isModified('startDate') || this.isModified('frequency')) this.renewalAnchor = undefined;
    // Include an occurrence due today until the reminder job confirms the send.
    const yesterday = new Date(Date.now() - 86400000);
    this.set(scheduleState(this, yesterday));
  }
});

// Auto-calculate renewal date if missing.
subscriptionSchema.pre('save', function (next) {
  if (this.endDate) return next();
  if(!this.renewalDate) {
    const renewalPeriods = {
      daily: 1,
      weekly: 7,
      monthly: 30,
      yearly: 365,
    };

    this.renewalDate = new Date(this.startDate);
    this.renewalDate.setDate(this.renewalDate.getDate() + renewalPeriods[this.frequency]);
  }

  // Auto-update the status if renewal date has passed
  if (this.renewalDate < new Date()) {
    this.status = 'expired';
  }

  next();
});

const Subscription = mongoose.model('Subscription', subscriptionSchema);

export default Subscription;
