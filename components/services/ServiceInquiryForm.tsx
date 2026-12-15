"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Script from "next/script";
import {
  AlertCircle,
  Check,
  CheckCircle,
  ChevronDown,
  Loader2,
  MailCheck,
  Send,
  ShieldCheck,
} from "lucide-react";
import {
  budgetOptions,
  servicePackages,
  timelineOptions,
} from "@/data/services";

declare global {
  interface Window {
    grecaptcha: any;
  }
}

const formSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  email: z.string().trim().email("Invalid email address").max(255),
  company: z.string().trim().max(120).optional().default(""),
  serviceId: z.string().trim().min(1, "Please choose a service"),
  budget: z.string().trim().min(1, "Please select a budget range"),
  timeline: z.string().trim().min(1, "Please select a target timeline"),
  currentStack: z.string().trim().max(250).optional().default(""),
  details: z
    .string()
    .trim()
    .min(15, "Please describe your goal or workflow (at least 15 characters)")
    .max(2500),
});

type FormValues = z.infer<typeof formSchema>;
type SubmitStatus = "idle" | "loading" | "success" | "error";

interface SelectOption {
  value: string;
  label: string;
}

function ModernSelect({
  id,
  value,
  options,
  onChange,
}: {
  id: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const selected = options.find((opt) => opt.value === value) || options[0];

  return (
    <div ref={containerRef} className="relative">
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="input-field flex items-center justify-between gap-2 text-left cursor-pointer"
      >
        <span className="truncate">{selected?.label}</span>
        <ChevronDown
          size={16}
          className={`flex-shrink-0 text-[rgb(var(--muted))] transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-labelledby={id}
          className="absolute left-0 right-0 mt-1.5 z-30 max-h-60 overflow-auto border border-[rgb(var(--border))] bg-[rgb(var(--surface))] shadow-xl py-1"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`px-3.5 py-2.5 text-sm flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  isSelected
                    ? "bg-[rgb(var(--accent)/0.12)] text-[rgb(var(--accent))] font-medium"
                    : "hover:bg-[rgb(var(--border)/0.35)]"
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && <Check size={14} className="flex-shrink-0" aria-hidden="true" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function ServiceInquiryForm({
  selectedServiceId,
}: {
  selectedServiceId?: string;
}) {
  const [status, setStatus] = useState<SubmitStatus>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;

  // Email OTP verification state
  const [otpInput, setOtpInput] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpMessage, setOtpMessage] = useState<{
    type: "info" | "error" | "success";
    text: string;
  } | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);
  const [verificationToken, setVerificationToken] = useState<string>("");

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    watch,
    formState: { errors },
    reset,
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      serviceId: selectedServiceId || servicePackages[0].id,
      budget: budgetOptions[1],
      timeline: timelineOptions[1],
    },
  });

  const watchedEmail = (watch("email") || "").trim().toLowerCase();
  const isEmailVerified =
    Boolean(verificationToken) && verifiedEmail === watchedEmail && watchedEmail !== "";

  useEffect(() => {
    if (selectedServiceId) {
      setValue("serviceId", selectedServiceId, { shouldValidate: true });
    }
  }, [selectedServiceId, setValue]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  // Reset verification if user modifies their email after verifying
  useEffect(() => {
    if (verifiedEmail && watchedEmail !== verifiedEmail) {
      setVerifiedEmail(null);
      setVerificationToken("");
      setOtpSent(false);
      setOtpInput("");
      setOtpMessage(null);
    }
  }, [watchedEmail, verifiedEmail]);

  const getRecaptcha = async (action: string): Promise<string> => {
    if (!siteKey || typeof window === "undefined" || !window.grecaptcha) {
      return "";
    }
    return new Promise<string>((resolve, reject) => {
      window.grecaptcha.ready(() => {
        window.grecaptcha
          .execute(siteKey, { action })
          .then((t: string) => resolve(t))
          .catch((err: unknown) => reject(err));
      });
    });
  };

  const sendOtp = async (email: string) => {
    setOtpSending(true);
    setOtpMessage(null);
    setErrorMsg("");

    try {
      const token = await getRecaptcha("send_service_otp");
      const res = await fetch("/api/service-otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          recaptchaToken: token,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (body.cooldownSeconds) setCooldown(Number(body.cooldownSeconds));
        throw new Error(body.message || "Could not send verification code");
      }

      setOtpSent(true);
      setCooldown(Number(body.cooldownSeconds || 60));
      setOtpMessage({
        type: "info",
        text: body.message || "6-digit code sent. Check your inbox.",
      });
    } catch (err) {
      setOtpMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to send OTP",
      });
    } finally {
      setOtpSending(false);
    }
  };

  const submitInquiry = async (values: FormValues, tokenToUse: string) => {
    setStatus("loading");
    setErrorMsg("");

    try {
      const recaptchaToken = await getRecaptcha("submit_service_inquiry");

      const res = await fetch("/api/service-inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          verificationToken: tokenToUse,
          recaptchaToken,
        }),
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.message || "Failed to submit project inquiry");
      }

      setStatus("success");
      setVerificationToken("");
      setVerifiedEmail(null);
      setOtpSent(false);
      setOtpMessage(null);
      reset({
        name: "",
        email: "",
        company: "",
        serviceId: selectedServiceId || servicePackages[0].id,
        budget: budgetOptions[1],
        timeline: timelineOptions[1],
        currentStack: "",
        details: "",
      });
    } catch (err) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong");
    }
  };

  const handleVerifyOtp = async () => {
    const cleanOtp = otpInput.replace(/\D/g, "").slice(0, 6);
    if (cleanOtp.length !== 6) {
      setOtpMessage({
        type: "error",
        text: "Please enter the 6-digit code sent to your email.",
      });
      return;
    }

    setOtpVerifying(true);
    setOtpMessage(null);

    try {
      const res = await fetch("/api/service-otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: watchedEmail, otp: cleanOtp }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.verificationToken) {
        throw new Error(body.message || "Invalid or expired verification code");
      }

      setVerificationToken(body.verificationToken);
      setVerifiedEmail(watchedEmail);
      setOtpSent(false);
      setOtpInput("");
      setOtpMessage(null);

      await submitInquiry(getValues(), body.verificationToken);
    } catch (err) {
      setOtpMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Verification failed",
      });
    } finally {
      setOtpVerifying(false);
    }
  };

  const onSubmit = async (values: FormValues) => {
    if (!isEmailVerified) {
      await sendOtp(values.email.trim().toLowerCase());
      return;
    }

    await submitInquiry(values, verificationToken);
  };

  if (status === "success") {
    return (
      <div
        role="status"
        className="flex flex-col items-center justify-center py-14 px-6 border border-[rgb(var(--border))] gap-4 text-center"
      >
        <CheckCircle className="w-11 h-11 text-[rgb(var(--accent))]" />
        <h3 className="text-2xl">Project inquiry received.</h3>
        <p className="text-[rgb(var(--muted))] text-base max-w-md">
          Thanks for verifying your email and sharing the scope. I&apos;ll review
          your workflow and reply within 24 hours.
        </p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="btn-ghost mt-2 text-sm py-3 px-5"
        >
          Send another inquiry
        </button>
      </div>
    );
  }

  return (
    <>
      {siteKey && (
        <Script
          src={`https://www.google.com/recaptcha/api.js?render=${siteKey}`}
          strategy="lazyOnload"
        />
      )}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        <div className="grid sm:grid-cols-2 gap-6">
          <div>
            <label htmlFor="svc-name" className="field-label">
              Name
            </label>
            <input
              id="svc-name"
              type="text"
              placeholder="Your name"
              autoComplete="name"
              aria-invalid={!!errors.name}
              className="input-field"
              {...register("name")}
            />
            {errors.name && (
              <p role="alert" className="text-xs mt-1.5 flex items-center gap-1 accent">
                <AlertCircle size={12} /> {errors.name.message}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label htmlFor="svc-email" className="field-label !mb-0">
                Work Email
              </label>
              {isEmailVerified && (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono uppercase tracking-wider text-emerald-500">
                  <ShieldCheck size={13} aria-hidden="true" /> Verified
                </span>
              )}
            </div>

            <input
              id="svc-email"
              type="email"
              placeholder="you@company.com"
              autoComplete="email"
              aria-invalid={!!errors.email}
              className="input-field"
              {...register("email")}
            />
            {errors.email && (
              <p role="alert" className="text-xs mt-1.5 flex items-center gap-1 accent">
                <AlertCircle size={12} /> {errors.email.message}
              </p>
            )}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-6">
          <div>
            <label htmlFor="svc-company" className="field-label">
              Company / Team (Optional)
            </label>
            <input
              id="svc-company"
              type="text"
              placeholder="Company or studio name"
              autoComplete="organization"
              className="input-field"
              {...register("company")}
            />
          </div>

          <div>
            <label htmlFor="svc-package" className="field-label">
              Service Package
            </label>
            <ModernSelect
              id="svc-package"
              value={watch("serviceId")}
              options={[
                ...servicePackages.map((pkg) => ({
                  value: pkg.id,
                  label: pkg.title,
                })),
                { value: "custom-engagement", label: "Custom Engagement / Other" },
              ]}
              onChange={(val) =>
                setValue("serviceId", val, { shouldValidate: true })
              }
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-6">
          <div>
            <label htmlFor="svc-budget" className="field-label">
              Estimated Budget
            </label>
            <ModernSelect
              id="svc-budget"
              value={watch("budget")}
              options={budgetOptions.map((opt) => ({ value: opt, label: opt }))}
              onChange={(val) =>
                setValue("budget", val, { shouldValidate: true })
              }
            />
          </div>

          <div>
            <label htmlFor="svc-timeline" className="field-label">
              Target Timeline
            </label>
            <ModernSelect
              id="svc-timeline"
              value={watch("timeline")}
              options={timelineOptions.map((opt) => ({ value: opt, label: opt }))}
              onChange={(val) =>
                setValue("timeline", val, { shouldValidate: true })
              }
            />
          </div>
        </div>

        <div>
          <label htmlFor="svc-stack" className="field-label">
            Current Tools / Stack (Optional)
          </label>
          <input
            id="svc-stack"
            type="text"
            placeholder="e.g., n8n, WhatsApp API, HubSpot, Next.js, Postgres, OpenAI"
            className="input-field"
            {...register("currentStack")}
          />
        </div>

        <div>
          <label htmlFor="svc-details" className="field-label">
            Project Scope &amp; Bottleneck
          </label>
          <textarea
            id="svc-details"
            rows={5}
            placeholder="Describe what you want built or automated, manual steps you want removed, and what success looks like..."
            aria-invalid={!!errors.details}
            className="textarea-field"
            {...register("details")}
          />
          {errors.details && (
            <p role="alert" className="text-xs mt-1.5 flex items-center gap-1 accent">
              <AlertCircle size={12} /> {errors.details.message}
            </p>
          )}
        </div>

        {status === "error" && (
          <div
            role="alert"
            className="px-4 py-3 text-sm flex items-center gap-2 border"
            style={{
              background: "rgba(255,77,31,0.08)",
              borderColor: "rgba(255,77,31,0.35)",
            }}
          >
            <AlertCircle size={15} className="flex-shrink-0" />
            <span>{errorMsg || "Unable to send inquiry. Please try again."}</span>
          </div>
        )}

        {/* Inline Email OTP Verification Panel */}
        {(otpSent || otpMessage) && !isEmailVerified && (
          <div className="border border-[rgb(var(--border))] bg-[rgb(var(--surface)/0.55)] p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <p className="meta inline-flex items-center gap-2">
                <MailCheck size={14} className="text-[rgb(var(--accent))]" />
                Verify your email to submit
              </p>
              <span className="text-xs text-[rgb(var(--muted))]">
                Sent to {watchedEmail}
              </span>
            </div>

            {otpSent && (
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpInput}
                  onChange={(e) =>
                    setOtpInput(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="000000"
                  aria-label="6-digit OTP verification code"
                  className="input-field !py-2.5 font-mono tracking-[0.35em] sm:max-w-[200px]"
                />
                <button
                  type="button"
                  disabled={otpVerifying || status === "loading" || otpInput.length !== 6}
                  onClick={handleVerifyOtp}
                  className="btn-primary !py-2.5 !px-5 text-sm justify-center disabled:opacity-50"
                >
                  {otpVerifying || status === "loading" ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      Verifying &amp; submitting…
                    </>
                  ) : (
                    "Verify & Submit Proposal"
                  )}
                </button>
                <button
                  type="button"
                  disabled={otpSending || cooldown > 0}
                  onClick={() => sendOtp(watchedEmail)}
                  className="text-xs font-mono uppercase tracking-wider accent hover:underline disabled:opacity-50 disabled:no-underline sm:ml-auto"
                >
                  {otpSending
                    ? "Sending…"
                    : cooldown > 0
                    ? `Resend in ${cooldown}s`
                    : "Resend OTP"}
                </button>
              </div>
            )}

            {otpMessage && (
              <p
                role={otpMessage.type === "error" ? "alert" : "status"}
                className={`text-xs flex items-center gap-1.5 ${
                  otpMessage.type === "error"
                    ? "accent"
                    : "text-[rgb(var(--muted))]"
                }`}
              >
                {otpMessage.type === "error" && <AlertCircle size={12} />}
                {otpMessage.text}
              </p>
            )}
          </div>
        )}

        <div className="space-y-2">
          <button
            type="submit"
            disabled={status === "loading" || otpSending || otpVerifying}
            className="btn-primary w-full justify-center disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {otpSending ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Sending verification code…
              </>
            ) : status === "loading" ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Sending scope…
              </>
            ) : (
              <>
                <Send size={16} />
                Request proposal
              </>
            )}
          </button>
        </div>
      </form>
    </>
  );
}
