import type { NextApiRequest, NextApiResponse } from "next";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { connectToDatabase } from "@/lib/mongodb";
import { getJwtSecret } from "@/lib/serviceApiHelpers";

const verifySchema = z.object({
  email: z.string().trim().email("Invalid email address").max(255),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit verification code"),
});

const MAX_ATTEMPTS = 5;

function hashOtp(email: string, otp: string): string {
  return crypto
    .createHmac("sha256", getJwtSecret())
    .update(`${email}:${otp}`)
    .digest("hex");
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<{
    success: boolean;
    message: string;
    verificationToken?: string;
  }>
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ success: false, message: "Method not allowed" });
  }

  const parsed = verifySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || "Invalid verification details",
    });
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  const now = new Date();

  try {
    const { db } = await connectToDatabase();
    const otps = db.collection("service_email_otps");
    const record = await otps.findOne({ email: normalizedEmail });

    if (!record) {
      return res.status(400).json({
        success: false,
        message: "No active verification code found. Please request a new OTP.",
      });
    }

    if (new Date(record.expiresAt).getTime() <= now.getTime()) {
      await otps.deleteOne({ email: normalizedEmail });
      return res.status(400).json({
        success: false,
        message: "Verification code expired. Please request a new OTP.",
      });
    }

    if ((record.attempts || 0) >= MAX_ATTEMPTS) {
      return res.status(429).json({
        success: false,
        message: "Too many incorrect attempts. Please request a new OTP.",
      });
    }

    const expectedHash = hashOtp(normalizedEmail, parsed.data.otp);
    const storedHash = String(record.otpHash || "");
    const isValid =
      expectedHash.length === storedHash.length &&
      crypto.timingSafeEqual(
        Buffer.from(expectedHash, "hex"),
        Buffer.from(storedHash, "hex")
      );

    if (!isValid) {
      const nextAttempts = (record.attempts || 0) + 1;
      await otps.updateOne(
        { email: normalizedEmail },
        { $set: { attempts: nextAttempts } }
      );
      const remaining = Math.max(0, MAX_ATTEMPTS - nextAttempts);
      return res.status(400).json({
        success: false,
        message:
          remaining > 0
            ? `Incorrect code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
            : "Too many incorrect attempts. Please request a new OTP.",
      });
    }

    // One-time use: remove OTP record once verified
    await otps.deleteOne({ email: normalizedEmail });

    const verificationToken = jwt.sign(
      {
        email: normalizedEmail,
        purpose: "service_inquiry_email_verified",
      },
      getJwtSecret(),
      { expiresIn: "30m" }
    );

    return res.status(200).json({
      success: true,
      message: "Email verified successfully.",
      verificationToken,
    });
  } catch (error) {
    console.error("Failed to verify OTP:", error);
    return res.status(500).json({
      success: false,
      message: "Verification failed. Please try again.",
    });
  }
}
