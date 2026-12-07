import express from 'express'
import { sendDailyReminders } from '../controllers/workflow.controller.js'
import { verifySchedule } from '../config/upstash.js'

const workflowRouter = express.Router()

workflowRouter.post('/daily-reminders', express.text({ type: () => true, limit: '4kb' }), verifySchedule, sendDailyReminders)

export default workflowRouter
