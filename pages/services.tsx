import type { GetStaticProps } from "next";
import Head from "next/head";
import Link from "@/components/ui/SiteLink";
import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Layers,
  Sparkles,
  Workflow,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import SplitText from "@/components/ui/SplitText";
import Reveal from "@/components/ui/Reveal";
import MagneticButton from "@/components/ui/MagneticButton";
import Section from "@/components/ui/Section";
import ServiceInquiryForm from "@/components/services/ServiceInquiryForm";
import { siteConfig, social } from "@/data/portfolio";
import {
  automationBlueprints,
  type CurrencyCode,
  deliverySteps,
  serviceConfig,
  serviceFaqs,
  servicePackages,
} from "@/data/services";

export default function ServicesPage() {
  const [currency, setCurrency] = useState<CurrencyCode>("USD");
  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    servicePackages[0].id
  );
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSelectPackage = (pkgId: string) => {
    setSelectedServiceId(pkgId);
    const el = document.getElementById("inquiry-form");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: siteConfig.url,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Services",
            item: `${siteConfig.url}/services`,
          },
        ],
      },
      {
        "@type": "WebPage",
        "@id": `${siteConfig.url}/services#webpage`,
        url: `${siteConfig.url}/services`,
        name: serviceConfig.pageTitle,
        description: serviceConfig.pageDescription,
        isPartOf: { "@id": `${siteConfig.url}/#website` },
        about: { "@id": `${siteConfig.url}/#person` },
      },
      ...servicePackages.map((pkg) => ({
        "@type": "Service",
        "@id": `${siteConfig.url}/services#${pkg.id}`,
        name: pkg.title,
        serviceType: "Software Engineering & AI Automation",
        description: pkg.tagline,
        provider: { "@id": `${siteConfig.url}/#person` },
        areaServed: "Worldwide",
      })),
    ],
  };

  return (
    <>
      <Head>
        <title>{serviceConfig.pageTitle}</title>
        <meta name="description" content={serviceConfig.pageDescription} />
        <meta name="keywords" content={serviceConfig.keywords} />
        <link rel="canonical" href={`${siteConfig.url}/services`} />

        <meta property="og:title" content={serviceConfig.pageTitle} />
        <meta property="og:description" content={serviceConfig.pageDescription} />
        <meta property="og:url" content={`${siteConfig.url}/services`} />

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </Head>

      <Navbar />

      <main id="main" className="pt-20 sm:pt-24">
        {/* 01 · Productized Packages */}
        <Section id="packages" number="01" label="Services">
          <div className="services-intro !mb-8">
            <div>
              <h1 className="section-title !mb-2">
                Services &amp; <em>Packages.</em>
              </h1>
              <p className="text-[rgb(var(--muted))] text-sm sm:text-base max-w-xl">
                Fixed-scope engineering sprints and milestone builds — pick a package to pre-fill your scope.
              </p>
            </div>

            <div className="currency-toggle" role="group" aria-label="Pricing currency">
              <span className="meta mr-3">Currency</span>
              <div className="theme-pill-group">
                {(["USD", "INR"] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={currency === code}
                    onClick={() => setCurrency(code)}
                    className={`theme-pill-btn ${currency === code ? "active" : ""}`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="services-package-grid !gap-5">
            {servicePackages.map((pkg, idx) => (
              <Reveal key={pkg.id} delay={idx * 0.05} className="service-card">
                <div className="service-card-top !p-5 !pb-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="meta">/{pkg.number}</span>
                    <span className="pill-muted inline-flex items-center gap-1.5 !text-[11px] !py-0.5 !px-2.5">
                      <Clock size={11} aria-hidden="true" />
                      {pkg.timeline}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between gap-4 mt-2.5">
                    <h3 className="service-card-title !mt-0 !mb-0 !text-xl sm:!text-2xl">
                      {pkg.title}
                    </h3>
                    <p className="service-price !text-lg sm:!text-xl whitespace-nowrap">
                      {pkg.price[currency]}
                    </p>
                  </div>
                  <p className="text-[rgb(var(--muted))] text-sm mt-1.5 line-clamp-2">
                    {pkg.tagline}
                  </p>
                </div>

                <div className="service-card-body !p-5 !pt-4">
                  <ul className="service-deliverables !space-y-1.5 !text-sm">
                    {pkg.deliverables.slice(0, 3).map((item) => (
                      <li key={item}>
                        <Check
                          size={14}
                          className="text-[rgb(var(--accent))] flex-shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="stack !mt-4 !mb-4">
                    {pkg.stack.slice(0, 4).map((tech) => (
                      <span key={tech} className="pill-muted !text-[11px] !py-0.5 !px-2">
                        {tech}
                      </span>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectPackage(pkg.id)}
                    className={`${
                      pkg.featured ? "btn-primary" : "btn-ghost"
                    } w-full justify-between text-sm py-2.5 px-4`}
                  >
                    <span>Start with this package</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                </div>
              </Reveal>
            ))}
          </div>
        </Section>

        {/* 02 · Automation & AI Blueprints */}
        <Section id="blueprints" number="02" label="n8n & AI blueprints">
          <div className="work-intro">
            <h2 className="section-title">
              Workflows I can
              <br />
              <em>build for you.</em>
            </h2>
            <p>
              Real operational systems combining visual n8n orchestration with
              custom FastAPI, Next.js, and LLM reasoning.
            </p>
          </div>

          <div>
            {automationBlueprints.map((bp, i) => (
              <Reveal key={bp.number} delay={i * 0.05} className="blueprint-row">
                <span className="meta">{bp.number}</span>

                <div>
                  <h3 className="blueprint-title">{bp.title}</h3>
                  <p className="meta mt-3 mb-5 inline-flex items-center gap-2">
                    <Workflow size={13} aria-hidden="true" />
                    Trigger: {bp.trigger}
                  </p>

                  <ol className="blueprint-flow">
                    {bp.flow.map((node, nodeIdx) => (
                      <li key={node}>
                        <span className="meta mr-2">0{nodeIdx + 1}</span>
                        <span>{node}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="blueprint-outcome">
                  <p className="meta mb-2 inline-flex items-center gap-1.5">
                    <Sparkles size={12} aria-hidden="true" />
                    Outcome
                  </p>
                  <p className="text-[rgb(var(--muted))] text-base mb-5">
                    {bp.outcome}
                  </p>
                  <div className="stack">
                    {bp.tools.map((tool) => (
                      <span key={tool} className="pill-muted">
                        {tool}
                      </span>
                    ))}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </Section>

        {/* 03 · Delivery Process */}
        <Section id="process" number="03" label="How we work">
          <h2 className="section-title">
            Built to be handed over,
            <br />
            <em>not locked in.</em>
          </h2>

          <div className="process-grid">
            {deliverySteps.map((item, i) => (
              <Reveal key={item.step} delay={i * 0.08} className="process-card">
                <span className="meta accent">Step {item.step}</span>
                <h3>{item.title}</h3>
                <p className="text-[rgb(var(--muted))]">{item.description}</p>
              </Reveal>
            ))}
          </div>
        </Section>

        {/* 04 · FAQ */}
        <Section id="faq" number="04" label="Common questions">
          <div className="faq-layout">
            <div>
              <h2 className="section-title">
                Details before
                <br />
                <em>we start.</em>
              </h2>
              <p className="text-[rgb(var(--muted))] max-w-md mb-6">
                Everything about ownership, API/hosting costs, n8n vs. custom
                code, and billing clarity.
              </p>
              <Link className="text-link inline-flex items-center gap-1.5 meta" href="/#work">
                <span>View engineering case studies</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="faq-list">
              {serviceFaqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={faq.question} className="faq-item">
                    <button
                      type="button"
                      className="faq-trigger"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                    >
                      <span>{faq.question}</span>
                      <ChevronDown
                        size={20}
                        className={`faq-chevron ${isOpen ? "open" : ""}`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <p className="faq-answer text-[rgb(var(--muted))]">
                        {faq.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </Section>

        {/* 05 · Scoped Project Inquiry */}
        <Section id="inquiry" number="05" label="Start a project">
          <h2 className="section-title">
            Tell me what you
            <br />
            need <em className="accent">built.</em>
          </h2>

          <div className="contact-grid mt-12">
            <div className="contact-details">
              <div>
                <h3 className="meta mb-3">Direct Email</h3>
                <a
                  className="text-link inline-flex items-center gap-1 break-all"
                  href={`mailto:${social.email}`}
                >
                  <span>{social.email}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                </a>
              </div>

              <div>
                <h3 className="meta mb-3">Discovery Call</h3>
                {serviceConfig.calUrl ? (
                  <a
                    href={serviceConfig.calUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-ghost text-sm py-3 px-5 inline-flex items-center gap-2"
                  >
                    <Calendar size={15} aria-hidden="true" />
                    <span>Book a 15-min call</span>
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </a>
                ) : (
                  <p className="text-[rgb(var(--muted))] text-base">
                    Prefer a quick call? Mention your timezone in the brief and
                    I&apos;ll send a calendar link within 24 hours.
                  </p>
                )}
              </div>

              <div>
                <h3 className="meta mb-3">Billing &amp; Delivery</h3>
                <p className="text-[rgb(var(--muted))] text-base">
                  Milestone billing in USD / EUR / INR. Full repo, workflow
                  JSON, and documentation transferred to you.
                </p>
              </div>

              <div>
                <h3 className="meta mb-3">Hiring Full-Time?</h3>
                <p className="text-[rgb(var(--muted))] text-base mb-3">
                  My core engineering portfolio and résumé are right here:
                </p>
                <div className="flex flex-wrap gap-4">
                  <Link className="text-link inline-flex items-center gap-1 meta" href="/">
                    <Layers size={13} aria-hidden="true" />
                    <span>Portfolio</span>
                  </Link>
                  <a className="text-link inline-flex items-center gap-1 meta" href="/resume">
                    <span>Résumé</span>
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>

            <div id="inquiry-form" className="scroll-mt-24">
              <ServiceInquiryForm selectedServiceId={selectedServiceId} />
            </div>
          </div>
        </Section>
      </main>

      <Footer />
    </>
  );
}

export const getStaticProps: GetStaticProps = async () => {
  return { props: {} };
};
