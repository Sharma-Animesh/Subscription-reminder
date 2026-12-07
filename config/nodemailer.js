import nodemailer from "nodemailer";
import { EMAIL_USER, EMAIL_PASSWORD } from "./env.js";

export const accountEmail = EMAIL_USER;

const transporter = nodemailer.createTransport({
  service: "gmail",
  connectionTimeout: 15000,
  greetingTimeout: 15000,
  socketTimeout: 30000,
  auth: {
    user: accountEmail,
    pass: EMAIL_PASSWORD,
  },
});


export default transporter
