import type { NextApiRequest, NextApiResponse } from "next";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { connectToDatabase } from "@/lib/mongodb";
import { servicePackages } from "@/data/services";
import {
  buildServiceInquiryEmails,
  createMailTransporter,
  getJwtSecret,
  hasMailConfigured,
  verifyRecaptchaToken,
} from "@/lib/serviceApiHelpers";

const inquirySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  email: z.string().trim().email("Invalid email address").max(255),
  company: z.string().trim().max(120).optional().default(""),
  serviceId: z.string().trim().min(1, "Please select a service").max(100),
  budget: z.string().trim().min(1, "Please select an estimated budget").max(100),
  timeline: z.string().trim().min(1, "Please select a timeline").max(100),
  currentStack: z.string().trim().max(250).optional().default(""),
  details: z
    .string()
    .trim()
    .min(15, "Please share at least 15 characters about your project")
    .max(2500),
  verificationToken: z
    .string()
    .trim()
    .min(1, "Please verify your email address with OTP before submitting"),
  recaptchaToken: z.string().optional(),
});

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<{ success: boolean; message: string; id?: string }>
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ success: false, message: "Method not allowed" });
  }

  const parsed = inquirySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || "Invalid inquiry data";
    return res.status(400).json({ success: false, message: firstIssue });
  }

  const data = parsed.data;

  try {
    const decoded = jwt.verify(data.verificationToken, getJwtSecret()) as {
      email?: string;
      purpose?: string;
    };
    if (
      decoded.purpose !== "service_inquiry_email_verified" ||
      decoded.email !== data.email.toLowerCase()
    ) {
      return res.status(403).json({
        success: false,
        message: "Email verification mismatch. Please verify your email again.",
      });
    }
  } catch {
    return res.status(403).json({
      success: false,
      message: "Email verification expired. Please verify your email with a new OTP.",
    });
  }

  const captcha = await verifyRecaptchaToken(data.recaptchaToken);
  if (!captcha.ok) {
    return res
      .status(captcha.status ?? 400)
      .json({ success: false, message: captcha.error || "Verification failed" });
  }

  const matchedPackage = servicePackages.find((pkg) => pkg.id === data.serviceId);
  const serviceTitle = matchedPackage?.title || data.serviceId;
  const now = new Date();

  let insertedId: string | undefined;
  let dbSaved = false;

  try {
    const { db } = await connectToDatabase();
    const doc = {
      name: data.name,
      email: data.email,
      company: data.company || null,
      serviceId: data.serviceId,
      serviceTitle,
      budget: data.budget,
      timeline: data.timeline,
      currentStack: data.currentStack || null,
      details: data.details,
      status: "new" as const,
      notes: null,
      createdAt: now,
      updatedAt: now,
    };
    const result = await db.collection("service_inquiries").insertOne(doc);
    insertedId = result.insertedId.toString();
    dbSaved = true;
  } catch (error) {
    console.error("Failed to save service inquiry to MongoDB:", error);
  }

  let emailSent = false;
  if (hasMailConfigured()) {
    try {
      const transporter = createMailTransporter();
      const { adminHtml, clientHtml } = buildServiceInquiryEmails({
        name: data.name,
        email: data.email,
        company: data.company,
        serviceTitle,
        budget: data.budget,
        timeline: data.timeline,
        currentStack: data.currentStack,
        details: data.details,
      });

      const recipient = process.env.MAIL_TO || process.env.MAIL_USER;
      await Promise.all([
        transporter.sendMail({
          from: `"Param Panwar" <contact@parampanwar.xyz>`,
          to: recipient,
          replyTo: data.email,
          subject: `Service Lead: ${serviceTitle} — ${data.name}`,
          html: adminHtml,
        }),
        transporter.sendMail({
          from: `"Param Panwar" <contact@parampanwar.xyz>`,
          to: data.email,
          subject: `Inquiry received — ${serviceTitle}`,
          html: clientHtml,
        }),
      ]);
      emailSent = true;
    } catch (error) {
      console.error("Service inquiry email error:", error);
    }
  }

  if (!dbSaved && !emailSent) {
    return res.status(500).json({
      success: false,
      message: "Unable to record your inquiry right now. Please email contact@parampanwar.xyz directly.",
    });
  }

  return res.status(200).json({
    success: true,
    message: "Project inquiry received. I will get back to you within 24 hours.",
    ...(insertedId ? { id: insertedId } : {}),
  });
}
