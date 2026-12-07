import mongoose from 'mongoose';
import connectToDatabase from '../database/mongodb.js';
import '../models/user.model.js';
import { runDailyReminders } from '../controllers/workflow.controller.js';

await connectToDatabase();
try {
  const result = await runDailyReminders();
  console.log(result);
  if (result.failed) process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
