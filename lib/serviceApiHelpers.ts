import type { NextApiRequest } from "next";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import { social } from "@/data/portfolio";

export function escapeHtml(unsafe: unknown): string {
  return String(unsafe ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function getJwtSecret(): string {
  return process.env.JWT_SECRET || "fallback_secret_key";
}

export function verifyAdminToken(req: NextApiRequest): boolean {
  const authHeader = req.headers.authorization;
  if (!authHeader) return false;

  const token = authHeader.startsWith("Bearer ")
    ? authHeader.substring(7)
    : authHeader;

  if (!token) return false;

  const jwtSecret = getJwtSecret();
  try {
    const decoded = jwt.verify(token, jwtSecret) as { is_admin?: boolean };
    return Boolean(decoded?.is_admin);
  } catch {
    return false;
  }
}

export async function verifyRecaptchaToken(
  token: string | undefined
): Promise<{ ok: boolean; error?: string; status?: number }> {
  const recaptchaSecret = process.env.RECAPTCHA_SECRET_KEY;
  if (!recaptchaSecret) {
    return { ok: true };
  }

  if (!token) {
    return {
      ok: false,
      status: 400,
      error: "reCAPTCHA verification token is missing",
    };
  }

  try {
    const verifyUrl = `https://www.google.com/recaptcha/api/siteverify?secret=${encodeURIComponent(
      recaptchaSecret
    )}&response=${encodeURIComponent(token)}`;
    const recaptchaRes = await fetch(verifyUrl, { method: "POST" });
    const recaptchaData = await recaptchaRes.json();

    if (!recaptchaData.success || recaptchaData.score < 0.5) {
      return {
        ok: false,
        status: 400,
        error: "reCAPTCHA verification failed. Submission identified as potential spam.",
      };
    }

    return { ok: true };
  } catch (error) {
    console.error("reCAPTCHA verification error:", error);
    return {
      ok: false,
      status: 500,
      error: "Spam verification failed. Please try again later.",
    };
  }
}

export function hasMailConfigured(): boolean {
  return Boolean(
    process.env.MAIL_HOST && process.env.MAIL_USER && process.env.MAIL_PASS
  );
}

export function createMailTransporter() {
  return nodemailer.createTransport({
    host: process.env.MAIL_HOST,
    port: Number(process.env.MAIL_PORT ?? 587),
    secure: false,
    auth: {
      user: process.env.MAIL_USER,
      pass: process.env.MAIL_PASS,
    },
  });
}

export interface ServiceInquiryEmailData {
  name: string;
  email: string;
  company?: string;
  serviceTitle: string;
  budget: string;
  timeline: string;
  currentStack?: string;
  details: string;
}

export function buildServiceInquiryEmails(data: ServiceInquiryEmailData) {
  const safeName = escapeHtml(data.name);
  const safeEmail = escapeHtml(data.email);
  const safeCompany = escapeHtml(data.company || "Individual / Not specified");
  const safeService = escapeHtml(data.serviceTitle);
  const safeBudget = escapeHtml(data.budget);
  const safeTimeline = escapeHtml(data.timeline);
  const safeStack = escapeHtml(data.currentStack || "Not specified");
  const safeDetailsHtml = escapeHtml(data.details).replace(/\n/g, "<br/>");

  const adminHtml = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:32px 16px;background:#F4F1EA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#121212;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;margin:0 auto;background:#FFFFFF;border:1px solid #D9D4C7;border-radius:12px;overflow:hidden;">
    <tr><td height="4" style="background:#FF4D1F;font-size:0;line-height:0;">&nbsp;</td></tr>
    <tr>
      <td style="padding:28px 32px;border-bottom:1px solid #EBE7DD;">
        <span style="font-family:Georgia,serif;font-size:20px;">Param Panwar — Service Lead</span>
      </td>
    </tr>
    <tr>
      <td style="padding:28px 32px;">
        <p style="margin:0 0 8px;font-family:monospace;font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#FF4D1F;">New Service Inquiry</p>
        <h1 style="margin:0 0 20px;font-family:Georgia,serif;font-size:24px;font-weight:normal;">${safeService}</h1>
        <table role="presentation" width="100%" cellpadding="6" cellspacing="0" style="background:#FAF8F5;border:1px solid #EBE7DD;border-radius:8px;margin-bottom:22px;font-size:14px;">
          <tr><td width="120" style="color:#6B675F;font-family:monospace;font-size:11px;text-transform:uppercase;">Client</td><td><strong>${safeName}</strong> (${safeCompany})</td></tr>
          <tr><td style="color:#6B675F;font-family:monospace;font-size:11px;text-transform:uppercase;">Email</td><td><a href="mailto:${safeEmail}" style="color:#FF4D1F;text-decoration:none;">${safeEmail}</a></td></tr>
          <tr><td style="color:#6B675F;font-family:monospace;font-size:11px;text-transform:uppercase;">Budget</td><td>${safeBudget}</td></tr>
          <tr><td style="color:#6B675F;font-family:monospace;font-size:11px;text-transform:uppercase;">Timeline</td><td>${safeTimeline}</td></tr>
          <tr><td style="color:#6B675F;font-family:monospace;font-size:11px;text-transform:uppercase;">Stack</td><td>${safeStack}</td></tr>
        </table>
        <p style="margin:0 0 8px;font-family:monospace;font-size:11px;text-transform:uppercase;color:#6B675F;">Project Scope</p>
        <div style="background:#FAF8F5;border-left:3px solid #FF4D1F;padding:18px 20px;margin-bottom:26px;font-size:15px;line-height:1.65;">${safeDetailsHtml}</div>
        <a href="mailto:${safeEmail}?subject=${encodeURIComponent(`Re: ${data.serviceTitle} inquiry`)}" style="display:inline-block;padding:12px 24px;background:#121212;color:#FFFFFF;font-family:monospace;font-size:12px;text-transform:uppercase;letter-spacing:.08em;text-decoration:none;border-radius:99px;">Reply to Client &rarr;</a>
        <a href="https://www.parampanwar.xyz/admin" style="display:inline-block;margin-left:14px;font-family:monospace;font-size:12px;text-transform:uppercase;color:#6B675F;text-decoration:none;">Open Admin &rarr;</a>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const clientHtml = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:32px 16px;background:#F4F1EA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#121212;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;margin:0 auto;background:#FFFFFF;border:1px solid #D9D4C7;border-radius:12px;overflow:hidden;">
    <tr><td height="4" style="background:#FF4D1F;font-size:0;line-height:0;">&nbsp;</td></tr>
    <tr>
      <td style="padding:28px 32px;border-bottom:1px solid #EBE7DD;">
        <span style="font-family:Georgia,serif;font-size:20px;">Param Panwar</span>
      </td>
    </tr>
    <tr>
      <td style="padding:28px 32px;">
        <p style="margin:0 0 8px;font-family:monospace;font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#FF4D1F;">Project Inquiry Received</p>
        <h1 style="margin:0 0 16px;font-family:Georgia,serif;font-size:26px;font-weight:normal;">Thanks for reaching out, ${safeName}.</h1>
        <p style="margin:0 0 20px;font-size:15px;line-height:1.7;color:#3A3834;">
          I've received your inquiry for <strong>${safeService}</strong> (${safeBudget}, ${safeTimeline}). I'll review your notes and reply personally within 24 hours with next steps or a quick discovery call link.
        </p>
        <div style="background:#FAF8F5;border-left:3px solid #FF4D1F;padding:16px 20px;margin-bottom:24px;font-size:14px;line-height:1.6;">${safeDetailsHtml}</div>
        <a href="https://www.parampanwar.xyz/services" style="display:inline-block;padding:12px 24px;background:#121212;color:#FFFFFF;font-family:monospace;font-size:12px;text-transform:uppercase;letter-spacing:.08em;text-decoration:none;border-radius:99px;">Back to Services &rarr;</a>
      </td>
    </tr>
    <tr>
      <td style="background:#FAF8F5;border-top:1px solid #EBE7DD;padding:20px 32px;font-size:12px;color:#6B675F;">
        Param Panwar · Full-Stack, AI Agents &amp; Workflow Automations · <a href="${social.linkedin}" style="color:#121212;">LinkedIn</a> · <a href="${social.github}" style="color:#121212;">GitHub</a>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { adminHtml, clientHtml };
}

export function buildOtpEmailHtml(otp: string, email: string): string {
  const safeOtp = escapeHtml(otp);
  const safeEmail = escapeHtml(email);
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:32px 16px;background:#F4F1EA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#121212;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto;background:#FFFFFF;border:1px solid #D9D4C7;border-radius:12px;overflow:hidden;">
    <tr><td height="4" style="background:#FF4D1F;font-size:0;line-height:0;">&nbsp;</td></tr>
    <tr>
      <td style="padding:24px 32px;border-bottom:1px solid #EBE7DD;">
        <span style="font-family:Georgia,serif;font-size:20px;">Param Panwar</span>
      </td>
    </tr>
    <tr>
      <td style="padding:28px 32px;">
        <p style="margin:0 0 8px;font-family:monospace;font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#FF4D1F;">Email Verification Code</p>
        <h1 style="margin:0 0 14px;font-family:Georgia,serif;font-size:24px;font-weight:normal;">Verify your email address</h1>
        <p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:#3A3834;">
          Use this 6-digit verification code to confirm <strong>${safeEmail}</strong> for your project inquiry on parampanwar.xyz:
        </p>
        <div style="background:#FAF8F5;border:1px solid #EBE7DD;border-left:3px solid #FF4D1F;padding:18px 24px;text-align:center;margin-bottom:22px;">
          <span style="font-family:'JetBrains Mono',Consolas,monospace;font-size:32px;letter-spacing:0.28em;font-weight:700;color:#121212;">${safeOtp}</span>
        </div>
        <p style="margin:0;font-size:13px;line-height:1.6;color:#6B675F;">
          This code expires in 10 minutes. If you didn&apos;t request this, you can safely ignore this email.
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
