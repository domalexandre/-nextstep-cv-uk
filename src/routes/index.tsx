import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  FileSearch,
  FileText,
  PenLine,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { HeroCvMockup } from "@/components/site/HeroCvMockup";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NextStep CV UK — Build a CV that moves you forward" },
      {
        name: "description",
        content:
          "Create or upload your CV, get ATS insights and build a professional application for the UK job market.",
      },
      { property: "og:title", content: "NextStep CV UK — Your next chapter starts here" },
      {
        property: "og:description",
        content: "Create, improve and download an ATS-friendly CV built for the UK job market.",
      },
    ],
  }),
  component: Index,
});

const STEPS = [
  {
    icon: FileText,
    title: "Start with your story",
    body: "Build a CV from scratch or bring your existing PDF, Word or text CV.",
  },
  {
    icon: Sparkles,
    title: "Make every word count",
    body: "See ATS insights and improve your writing with intelligent guidance.",
  },
  {
    icon: PenLine,
    title: "Make your move",
    body: "Choose a clean template and download your CV when you're ready.",
  },
];

const FEATURES = [
  "Six professional A4 templates",
  "Live preview as you type",
  "Upload a PDF, Word or text CV",
  "ATS CV score out of 100",
  "Job description matcher",
  "AI cover letter generator",
  "Job application tracker",
  "Direct PDF and Word downloads",
];

function Index() {
  return (
    <SiteLayout>
      <section className="nextstep-home-hero">
        <div className="nextstep-home-hero__grid" aria-hidden="true" />
        <div className="nextstep-home-hero__glow" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-5 pb-12 pt-16 sm:px-8 lg:min-h-[670px] lg:grid-cols-[0.86fr_1.14fr] lg:gap-4 lg:py-14">
          <div className="relative z-10 max-w-xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-300/25 bg-teal-300/10 px-4 py-2 text-xs font-semibold tracking-[0.12em] text-teal-200 uppercase">
              <ShieldCheck className="size-4" /> Your career, in motion
            </span>
            <h1 className="mt-7 text-5xl font-bold leading-[1.06] tracking-tight text-white sm:text-6xl lg:text-[4.3rem]">
              Your next chapter{" "}
              <span className="nextstep-home-hero__headline-accent">starts here.</span>
            </h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-slate-300 sm:text-lg">
              From a blank page to a CV that feels like you. Create, upload and sharpen your CV for
              the UK job market — all in one place.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                to="/builder"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-teal-300 px-6 text-sm font-bold text-slate-950 shadow-[0_12px_34px_-12px_oklch(0.75_0.15_175_/_55%)] transition hover:-translate-y-0.5 hover:bg-teal-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-200"
              >
                Create my CV <ArrowRight className="size-4" />
              </Link>
              <Link
                to="/ats-checker"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/5 px-6 text-sm font-semibold text-white backdrop-blur transition hover:border-teal-200/60 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-200"
              >
                <FileSearch className="size-4 text-teal-200" /> Upload my CV
              </Link>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-medium text-slate-300">
              <span className="inline-flex items-center gap-2">
                <Check className="size-4 text-teal-300" /> UK-focused
              </span>
              <span className="inline-flex items-center gap-2">
                <Check className="size-4 text-teal-300" /> ATS-friendly
              </span>
              <span className="inline-flex items-center gap-2">
                <Check className="size-4 text-teal-300" /> Free to start
              </span>
            </div>
          </div>
          <div className="relative min-w-0">
            <HeroCvMockup />
          </div>
        </div>
        <div className="nextstep-home-hero__bottom" aria-hidden="true" />
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="max-w-2xl">
          <p className="nextstep-eyebrow">A BETTER WAY FORWARD</p>
          <h2 className="mt-3 text-3xl font-bold text-slate-900 sm:text-4xl">
            From first draft to first impression.
          </h2>
          <p className="mt-4 text-base leading-7 text-slate-600">
            The right tools make the next step feel possible. Keep your experience at the centre,
            with guidance when you need it.
          </p>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <article key={step.title} className="nextstep-step-card">
              <div className="flex items-start justify-between">
                <span className="nextstep-step-card__icon">
                  <step.icon className="size-5" />
                </span>
                <span className="text-xs font-bold tracking-widest text-slate-400">
                  0{index + 1}
                </span>
              </div>
              <h3 className="mt-9 text-xl font-bold text-slate-900">{step.title}</h3>
              <p className="mt-3 text-sm leading-6 text-slate-600">{step.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="nextstep-feature-band">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:py-24">
          <div>
            <p className="nextstep-eyebrow">YOUR WHOLE APPLICATION WORKSPACE</p>
            <h2 className="mt-3 text-3xl font-bold text-slate-900 sm:text-4xl">
              Everything you need to land the interview.
            </h2>
            <p className="mt-4 max-w-lg leading-7 text-slate-600">
              Bring your experience. We&apos;ll help you shape it into a clear, confident
              application.
            </p>
            <Link
              to="/ats-checker"
              className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-slate-900 underline decoration-teal-400 decoration-2 underline-offset-8 hover:text-teal-700"
            >
              Explore the ATS checker <ArrowRight className="size-4" />
            </Link>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {FEATURES.map((item) => (
              <li
                key={item}
                className="flex min-h-16 items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm"
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700">
                  <CheckCircle2 className="size-4" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="nextstep-final-card">
          <div className="nextstep-final-card__ring" aria-hidden="true" />
          <div className="relative z-10 max-w-2xl">
            <span className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.16em] text-teal-200 uppercase">
              <Sparkles className="size-4" /> MAKE YOUR NEXT MOVE
            </span>
            <h2 className="mt-5 text-3xl font-bold text-white sm:text-4xl">
              The future of your career starts with one page.
            </h2>
            <p className="mt-4 max-w-xl leading-7 text-slate-300">
              Whether it&apos;s your first job in the UK or your next promotion, give your story the
              space it deserves.
            </p>
            <Link
              to="/builder"
              className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-teal-300 px-6 text-sm font-bold text-slate-950 transition hover:bg-teal-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-200"
            >
              Create my CV <ArrowRight className="size-4" />
            </Link>
          </div>
          <FileText
            className="absolute -bottom-12 right-10 size-64 rotate-[-12deg] text-white/5 sm:right-16 sm:size-80"
            aria-hidden="true"
          />
        </div>
      </section>
    </SiteLayout>
  );
}
