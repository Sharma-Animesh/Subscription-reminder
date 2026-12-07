# Subscription Model

> 0/18 mastered · 0% complete

## Reading your own list

- 🔵 **A signed-in user checks an empty list** (in progress)
  - GET /api/v1/subscriptions/user/:id. Follow the caller, account ID, token, authorize, getUserSubscriptions, owner filter and empty result.

## Starting the application

- ⚪ **Start scripts and settings** (unexplored)
  - package.json, package-lock.json, app.js and config/env.js. Map runtime dependencies to imports and distinguish development tools.
- ⚪ **Receiving a request** (unexplored)
  - GET / in app.js. Follow the parsers, arcjetMiddleware, route groups, errorMiddleware and the order of app.listen and connectToDatabase.
- ⚪ **Arcjet and error responses** (unexplored)
  - config/acrjet.js, middlewares/arcjet.middleware.js and middlewares/error.middleware.js. Trace protect, permitted and denied decisions and error translation.

## Accounts and the database

- ⚪ **How MongoDB stores a User** (unexplored)
  - database/mongodb.js and models/user.model.js. Trace name, email, password, \_id, \_\_v, createdAt and updatedAt. Inspect field rules, defaults and declared indexes, readers and writers, and sample documents before and after sign-up.
- ⚪ **Creating an account** (unexplored)
  - POST /api/v1/auth/sign-up -> signUp. Duplicate email, password hashing, transaction, token and response fields.
- ⚪ **Signing in and proving identity** (unexplored)
  - POST /api/v1/auth/sign-in -> signIn. Bearer token verification in authorize. The sign-out declaration is commented out.
- ⚪ **Reading user records** (unexplored)
  - GET /api/v1/users -> getUsers. GET /api/v1/users/:id -> authorize and getUser. Compare fields returned and account access checks.
- ⚪ **User route placeholders** (unexplored)
  - POST /api/v1/users, PUT /api/v1/users/:id and DELETE /api/v1/users/:id return titles.

## Subscriptions and renewal dates

- ⚪ **How MongoDB stores a Subscription** (unexplored)
  - models/subscription.model.js. Trace name, price, currency, frequency, category, paymentMethod, status, startDate, renewalDate, user, \_id, \_\_v, createdAt and updatedAt. Inspect field rules, defaults, indexes, reference to User, readers and writers, and before/after documents.
- ⚪ **Adding a subscription** (unexplored)
  - POST /api/v1/subscriptions -> authorize and createSubscription. Save the owner, request reminder work, return subscription and workflowRunId. Compare storage before and after a failed trigger or repeated submission.
- ⚪ **Subscription dates and states** (unexplored)
  - Follow active, cancelled and expired values, supplied status, pre-save date calculation, expiry on save, and behavior as time passes. Check which operations can actually change a record.
- ⚪ **Subscription route placeholders and matching order** (unexplored)
  - GET /api/v1/subscriptions, GET /api/v1/subscriptions/:id, PUT /api/v1/subscriptions/:id, DELETE /api/v1/subscriptions/:id and PUT /api/v1/subscriptions/:id/cancel return titles.
  - GET /api/v1/subscriptions/upcoming-renewals is declared after GET /api/v1/subscriptions/:id.

## Reminder scheduling and email

- ⚪ **Starting and receiving a reminder workflow** (unexplored)
  - config/upstash.js and workflowClient.trigger use Upstash Workflow/QStash. Trace the outbound request, retries setting and inbound POST /api/v1/workflows/subscription/reminder -> sendReminders.
- ⚪ **Waiting until a reminder date** (unexplored)
  - fetchSubscription, sleepUntilReminder and triggerReminder. Follow the 7, 5, 2 and 1 day steps, missing or inactive subscriptions, past dates, unconditional calls, duplicate and late deliveries.
- ⚪ **Preparing and sending mail** (unexplored)
  - sendReminderEmail, emailTemplates, generateEmailTemplate, Nodemailer and Gmail. Inspect format spelling, asynchronous completion and delivery failures. Distinguish attempted work from observed delivery.

## Rebuilding and testing

- ⚪ **One working piece at a time** (unexplored)
  - Proposed build sequence: welcome response, MongoDB connection, User, sign-up and sign-in, owner-scoped subscriptions, reminder scheduling, mail delivery, request protection and failure tests. Identify prerequisites and a pass/fail check for each piece.
- ⚪ **Evidence of project history** (unexplored)
  - This copy has no Git metadata or project migration files. Historical implementation order and deployed database state are unverified.
