export type CurrencyCode = "USD" | "INR";

export interface ServicePackage {
  id: string;
  number: string;
  title: string;
  tagline: string;
  timeline: string;
  price: Record<CurrencyCode, string>;
  billingNote: string;
  idealFor: string;
  deliverables: string[];
  stack: string[];
  featured?: boolean;
}

export interface AutomationBlueprint {
  number: string;
  title: string;
  trigger: string;
  flow: string[];
  outcome: string;
  tools: string[];
}

export interface DeliveryStep {
  step: string;
  title: string;
  description: string;
}

export interface ServiceFaq {
  question: string;
  answer: string;
}

export const serviceConfig = {
  pageTitle: "Services — Full-Stack, Generative AI & n8n Automations | Param Panwar",
  pageDescription:
    "Productized full-stack web apps, autonomous AI agents, RAG pipelines, and n8n workflow automations engineered by Param Panwar.",
  keywords:
    "n8n Automation Freelancer, Generative AI Developer, RAG Pipeline Consulting, Full-Stack Next.js FastAPI Services, Param Panwar Services",
  calUrl: process.env.NEXT_PUBLIC_CAL_URL || "",
};

export const servicePackages: ServicePackage[] = [
  {
    id: "n8n-workflow-sprint",
    number: "01",
    title: "n8n & Workflow Automation Sprint",
    tagline:
      "Eliminate manual ops with resilient multi-step automations, webhooks, and AI triage.",
    timeline: "3 – 7 days",
    price: {
      USD: "From $600",
      INR: "From ₹35,000",
    },
    billingNote: "Fixed scope · 50% upfront / 50% handover",
    idealFor: "Founders, ops teams & agencies drowning in repetitive CRM, Slack, WhatsApp, or sheet work.",
    deliverables: [
      "1–3 production n8n / Make workflows with custom JS or Python logic",
      "LLM classification, extraction, or summarization nodes (OpenAI / Gemini / Claude)",
      "Automatic retry logic, error-handling routes, and failure alerts",
      "Self-hosted Docker setup or n8n Cloud configuration + Loom walkthrough",
    ],
    stack: ["n8n", "Webhooks", "OpenAI / Gemini", "REST APIs", "Docker"],
  },
  {
    id: "ai-agent-rag",
    number: "02",
    title: "AI Agent & RAG Pipeline System",
    tagline:
      "Production conversational agents, document Q&A, and tool-calling assistants grounded in your data.",
    timeline: "2 – 3 weeks",
    price: {
      USD: "From $2,200",
      INR: "From ₹1,20,000",
    },
    billingNote: "Milestone-based · Full source ownership",
    idealFor: "Businesses wanting accurate knowledge retrieval, support copilots, or WhatsApp/web AI workflows.",
    deliverables: [
      "End-to-end RAG ingestion pipeline (chunking, embeddings, hybrid search)",
      "Autonomous tool-calling AI agent connected to your APIs & databases",
      "FastAPI or Node.js orchestration service with streaming & guardrails",
      "Usage logging, prompt versioning, and deployment documentation",
    ],
    stack: ["AI Agents", "RAG", "FastAPI", "Vector DBs", "OpenAI", "Gemini"],
    featured: true,
  },
  {
    id: "fullstack-ai-mvp",
    number: "03",
    title: "Full-Stack Web App & AI MVP",
    tagline:
      "Go from concept or internal spreadsheet to a fast, scalable Next.js + Python/Node product.",
    timeline: "3 – 5 weeks",
    price: {
      USD: "From $3,500",
      INR: "From ₹2,00,000",
    },
    billingNote: "Milestone-based · Production deployment included",
    idealFor: "Startups launching AI-powered SaaS products or teams needing bespoke internal portals.",
    deliverables: [
      "Responsive Next.js + TypeScript frontend with clean editorial or product UI",
      "Scalable FastAPI / Node.js API layer with PostgreSQL or MongoDB schema",
      "Authentication, role permissions, third-party APIs & payment integrations",
      "Embedded AI workflows or n8n webhook triggers ready for day-one users",
    ],
    stack: ["Next.js", "TypeScript", "FastAPI", "PostgreSQL", "MongoDB", "AWS / Vercel"],
  },
  {
    id: "audit-and-retainer",
    number: "04",
    title: "Architecture Audit & AI Ops Retainer",
    tagline:
      "Start with a 90-minute technical blueprint, or keep your automations monitored and evolving monthly.",
    timeline: "90-min Audit · Monthly Care",
    price: {
      USD: "$150 Audit · $400/mo Care",
      INR: "₹8,000 Audit · ₹25,000/mo Care",
    },
    billingNote: "Audit fee credited 100% if you proceed with a build",
    idealFor: "Teams deciding between n8n vs. custom code, or running live workflows that need an on-call engineer.",
    deliverables: [
      "90-minute live architecture review + written system & cost roadmap",
      "Monthly retainer: execution monitoring, API break fixes & prompt tuning",
      "Continuous workflow expansion & priority turnaround for new integrations",
      "Clear separation of build fees from your direct cloud/API token usage",
    ],
    stack: ["System Design", "n8n", "FastAPI", "Next.js", "Observability"],
  },
];

export const automationBlueprints: AutomationBlueprint[] = [
  {
    number: "01",
    title: "Inbound Lead Qualifier & CRM Router",
    trigger: "Website form, WhatsApp message, or Typeform submission",
    flow: [
      "Webhook ingests lead payload",
      "Enriches company & context via API",
      "LLM scores intent & drafts tailored reply",
      "Syncs CRM + pings Slack/WhatsApp instantly",
    ],
    outcome: "Under-60-second lead response and zero manual spreadsheet copy-pasting.",
    tools: ["n8n", "OpenAI / Gemini", "Webhooks", "HubSpot / Notion", "Slack"],
  },
  {
    number: "02",
    title: "Grounded RAG Support & Docs Copilot",
    trigger: "Customer question via web widget, email, or WhatsApp API",
    flow: [
      "Hybrid vector + keyword lookup in your knowledge base",
      "Agent decides whether to answer or call order/account APIs",
      "Drafts cited response or escalates edge cases to humans",
    ],
    outcome: "Handles repetitive Tier-1 queries reliably while keeping humans in control of sensitive edge cases.",
    tools: ["FastAPI", "RAG", "Vector DB", "Gemini / OpenAI", "n8n"],
  },
  {
    number: "03",
    title: "Automated Ops, Invoices & Weekly Digest",
    trigger: "Scheduled cron or payment/order webhook event",
    flow: [
      "Pulls records across Postgres, Stripe/Razorpay, and ops tools",
      "Validates anomalies & compiles structured summary",
      "Generates PDF/report and delivers to stakeholders",
    ],
    outcome: "Replaces hours of weekly manual reconciliation with deterministic, auditable runs.",
    tools: ["n8n", "Python / Node.js", "PostgreSQL", "SMTP", "Docker"],
  },
  {
    number: "04",
    title: "Custom Full-Stack Portal + Webhook Engine",
    trigger: "User action inside a Next.js SaaS or internal admin tool",
    flow: [
      "Authenticated Next.js dashboard dispatches job",
      "FastAPI / Redis worker executes heavy AI or data pipeline",
      "n8n orchestrates downstream emails, CRM & notifications",
    ],
    outcome: "Combines custom software flexibility with fast visual workflow iteration.",
    tools: ["Next.js", "FastAPI", "Redis", "MongoDB / Postgres", "n8n"],
  },
];

export const deliverySteps: DeliveryStep[] = [
  {
    step: "01",
    title: "Discovery & Fixed Scope",
    description:
      "We map your bottlenecks, existing tools, and success criteria — then lock a clear deliverable list, timeline, and fixed price before a single line is built.",
  },
  {
    step: "02",
    title: "Build & Iterative Demos",
    description:
      "I engineer the full-stack application, AI pipelines, or n8n workflows modularly with real test data and share progress previews so there are zero surprises.",
  },
  {
    step: "03",
    title: "Handover, Docs & Optional Care",
    description:
      "Everything deploys into your own cloud/repo with full IP ownership, architecture docs, and Loom walkthroughs — plus optional monthly care if you want ongoing support.",
  },
];

export const serviceFaqs: ServiceFaq[] = [
  {
    question: "Who owns the code, workflows, and prompts once built?",
    answer:
      "You do — 100%. All custom repositories, n8n workflow JSONs, prompts, and infrastructure configs are delivered directly into your accounts upon completion.",
  },
  {
    question: "Are hosting, n8n subscriptions, and LLM API costs included?",
    answer:
      "No — keeping infrastructure in your own accounts (Vercel, AWS/VPS, n8n Cloud or self-hosted Docker, OpenAI/Gemini API keys) protects your ownership and avoids hidden markups. I help estimate monthly running costs upfront.",
  },
  {
    question: "Should we use n8n or custom FastAPI / Node.js code?",
    answer:
      "Use n8n when connecting standard SaaS tools and fast-changing business rules; use FastAPI/Node.js when you need low-latency streaming, complex auth, heavy RAG pipelines, or custom databases. Often the best setup pairs both.",
  },
  {
    question: "How do payments work for international and Indian clients?",
    answer:
      "Projects are billed on clear milestones (typically 50% upfront, 50% on verified delivery). International clients can pay via international bank transfer / card invoicing (Wise / Skydo / Razorpay international), and Indian clients via UPI, bank transfer, or Razorpay.",
  },
  {
    question: "Are you still open to full-time software engineering roles?",
    answer:
      "Yes — my core portfolio and engineering track record remain focused on full-stack and AI systems. Select consulting sprints and builds are scoped cleanly so commitments and timelines stay transparent on both sides.",
  },
];

export const budgetOptions = [
  "Audit ($150 / ₹8k)",
  "$500 – $1,500 (₹35k – ₹1L)",
  "$1,500 – $3,500 (₹1L – ₹2.5L)",
  "$3,500 – $7,500+ (₹2.5L+)",
  "Monthly Care Retainer",
] as const;

export const timelineOptions = [
  "ASAP (Within 1–2 weeks)",
  "This month",
  "1 – 3 months",
  "Flexible / Exploring",
] as const;
