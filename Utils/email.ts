// // Utils/email.ts - النسخة النهائية لـ Gmail
import { config } from "dotenv";
import { randomInt } from "node:crypto";
import nodemailer from "nodemailer";

config();

export type EmailResponse = {
  success: boolean;
  messageId?: string;
  error?: string;
};

export type EmailOptions = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

export function createTransporter() {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER || "",
      pass: process.env.EMAIL_PASS || "",
    },
  });

  return transporter;
}

export async function sendEmail(options: EmailOptions): Promise<EmailResponse> {
  try {
    const transporter = createTransporter();
    await transporter.verify();
    const info = await transporter.sendMail({
      from: `"${process.env.APP_NAME}" <${process.env.EMAIL_USER}>`,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text || options.subject,
    });
    return {
      success: true,
      messageId: info.messageId,
    };
  } catch (error: any) {
    console.error("Error:", error.message);
    console.error("Code:", error.code);

    if (error.message.includes("BadCredentials")) {
      console.error("\n🚨 SOLUTION:");
      console.error("1. Go to: https://myaccount.google.com/apppasswords");
      console.error("2. Delete old App Password");
      console.error("3. Create NEW App Password");
      console.error("4. Copy ALL 16 characters");
      console.error("5. Update .env file");
    }
    return {
      success: false,
      error: error.message,
    };
  }
}
export function generateOtp() {
  return randomInt(100000, 999999).toString();
}
