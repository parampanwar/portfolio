import type { NextApiRequest, NextApiResponse } from "next";
import crypto from "crypto";
import { z } from "zod";
import { connectToDatabase } from "@/lib/mongodb";
import {
  buildOtpEmailHtml,
  createMailTransporter,
  getJwtSecret,
  hasMailConfigured,
  verifyRecaptchaToken,
} from "@/lib/serviceApiHelpers";

const sendSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").max(255),
  recaptchaToken: z.string().optional(),
});

const COOLDOWN_SECONDS = 60;
const OTP_TTL_MS = 10 * 60 * 1000;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_SENDS_PER_WINDOW = 5;

function hashOtp(email: string, otp: string): string {
  return crypto
    .createHmac("sha256", getJwtSecret())
    .update(`${email}:${otp}`)
    .digest("hex");
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<{ success: boolean; message: string; cooldownSeconds?: number }>
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ success: false, message: "Method not allowed" });
  }

  const parsed = sendSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || "Invalid email address",
    });
  }

  const captcha = await verifyRecaptchaToken(parsed.data.recaptchaToken);
  if (!captcha.ok) {
    return res
      .status(captcha.status ?? 400)
      .json({ success: false, message: captcha.error || "Verification failed" });
  }

  if (!hasMailConfigured()) {
    return res.status(500).json({
      success: false,
      message: "Email service is not configured on this server.",
    });
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  const now = new Date();

  try {
    const { db } = await connectToDatabase();
    const otps = db.collection("service_email_otps");

    const existing = await otps.findOne({ email: normalizedEmail });
    if (existing?.lastSentAt) {
      const elapsedSec = Math.floor(
        (now.getTime() - new Date(existing.lastSentAt).getTime()) / 1000
      );
      if (elapsedSec < COOLDOWN_SECONDS) {
        const remaining = COOLDOWN_SECONDS - elapsedSec;
        return res.status(429).json({
          success: false,
          message: `Please wait ${remaining}s before requesting another code.`,
          cooldownSeconds: remaining,
        });
      }
    }

    const windowStart = existing?.windowStart ? new Date(existing.windowStart) : now;
    const withinWindow = now.getTime() - windowStart.getTime() < WINDOW_MS;
    const sendCount = withinWindow ? (existing?.sendCount || 0) + 1 : 1;

    if (sendCount > MAX_SENDS_PER_WINDOW) {
      return res.status(429).json({
        success: false,
        message: "Too many OTP requests. Please try again in 15 minutes.",
      });
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = hashOtp(normalizedEmail, otp);
    const expiresAt = new Date(now.getTime() + OTP_TTL_MS);

    await otps.updateOne(
      { email: normalizedEmail },
      {
        $set: {
          email: normalizedEmail,
          otpHash,
          attempts: 0,
          expiresAt,
          lastSentAt: now,
          windowStart: withinWindow ? windowStart : now,
          sendCount,
        },
      },
      { upsert: true }
    );

    const transporter = createMailTransporter();
    await transporter.sendMail({
      from: `"Param Panwar" <contact@parampanwar.xyz>`,
      to: parsed.data.email,
      subject: `${otp} is your verification code`,
      html: buildOtpEmailHtml(otp, parsed.data.email),
    });

    return res.status(200).json({
      success: true,
      message: "Verification code sent. Check your inbox.",
      cooldownSeconds: COOLDOWN_SECONDS,
    });
  } catch (error) {
    console.error("Failed to send verification OTP:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to send verification code. Please try again.",
    });
  }
}
