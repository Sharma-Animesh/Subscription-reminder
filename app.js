import express from "express";
import { fileURLToPath } from "node:url";
import cookieParser from "cookie-parser";

import { PORT } from "./config/env.js";

import userRouter from "./routes/user.routes.js";

import authRouter from "./routes/auth.routes.js";

import subscriptionRouter from "./routes/subscription.routes.js";
import connectToDatabase from "./database/mongodb.js";
import errorMiddleware from "./middlewares/error.middleware.js";
import arcjetMiddleware from "./middlewares/arcjet.middleware.js";
import workflowRouter from "./routes/workflow.routes.js";

const app = express();
app.use(express.static(fileURLToPath(new URL('./public/', import.meta.url))));

app.use("/api/v1/workflows", workflowRouter);
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(arcjetMiddleware)

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/users", userRouter);
app.use("/api/v1/subscriptions", subscriptionRouter);

app.use(errorMiddleware);

await connectToDatabase();
app.listen(PORT, () => {
  console.log(
    `Subscription tracker api is running on http://localhost:${PORT}`
  );
});

export default app;
