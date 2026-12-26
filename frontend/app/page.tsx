import type { Metadata } from "next";
import Link from "next/link";
import { Manrope } from "next/font/google";
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  Check,
  Clock3,
  Globe2,
  Layers2,
  ScanLine,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

const manrope = Manrope({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "PulseGuard | A clearer view of your websites",
  description:
    "Keep track of your websites and see their latest check results with PulseGuard.",
};

const features = [
  {
    icon: Globe2,
    number: "01",
    title: "Keep everything in view",
    description:
      "Bring the websites you care about into one simple, organized space.",
  },
  {
    icon: ScanLine,
    number: "02",
    title: "Check when you need to",
    description:
      "Run a check and see whether your website is responding, right from your dashboard.",
  },
  {
    icon: Clock3,
    number: "03",
    title: "See what happened",
    description:
      "Look back at recent checks and get a clearer picture of your website's response.",
  },
];

export default function Home() {
  return (
    <main
      className={`${manrope.className} landing min-h-screen bg-[#f7f9f6] text-[#153a33]`}
    >
      <header className="border-b border-[#dfe9df] bg-[#f7f9f6]">
        <nav
          aria-label="Main navigation"
          className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 sm:px-10 lg:px-16"
        >
          <Link
            href="/"
            className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#153a33] text-[#b7eeaa]">
              <Activity size={20} strokeWidth={2.5} />
            </span>
            PulseGuard<span className="-ml-2 text-emerald-600">.</span>
          </Link>
          <div className="flex items-center gap-3 sm:gap-6">
            <a
              href="#how-it-works"
              className="hidden text-sm font-semibold text-[#536b62] transition hover:text-[#153a33] sm:block"
            >
              How it works
            </a>
            <ThemeToggle />
            <Link
              href="/login"
              className="text-sm font-semibold text-[#153a33] hover:text-emerald-700"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="rounded-full bg-[#153a33] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#245849] sm:text-sm"
            >
              Get started <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </nav>
      </header>

      <section className="relative overflow-hidden border-b border-[#dfe9df]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[-12rem] top-[-10rem] size-[38rem] rounded-full bg-[#e2f2de] blur-3xl"
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-6 pb-20 pt-20 sm:px-10 sm:pt-28 lg:grid-cols-[1fr_0.95fr] lg:gap-16 lg:px-16 lg:pb-28 lg:pt-32">
          <div className="max-w-2xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#cfe2cf] bg-white/70 px-3 py-2 text-[11px] font-extrabold uppercase tracking-[0.15em] text-[#477d5f]">
              <span className="size-2 rounded-full bg-[#56b66d]" /> A little
              more peace of mind
            </div>
            <h1 className="text-5xl font-semibold leading-[1.06] tracking-[-0.055em] sm:text-6xl xl:text-[4.6rem]">
              A clearer view of{" "}
              <span className="text-[#5c9d70]">what&apos;s online.</span>
            </h1>
            <p className="mt-7 max-w-lg text-base leading-8 text-[#667b70] sm:text-lg">
              Your websites do a lot. Keep an eye on them with a simple space to
              check their status and see what happened.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-5">
              <Link
                href="/register"
                className="inline-flex h-13 items-center gap-3 rounded-full bg-[#153a33] px-6 text-sm font-bold text-white shadow-lg shadow-[#153a33]/10 transition hover:bg-[#245849]"
              >
                Create your account <ArrowRight size={17} />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 text-sm font-bold text-[#49685a] hover:text-[#153a33]"
              >
                See how it works <ArrowDownRight size={17} />
              </a>
            </div>
            <p className="mt-8 flex items-center gap-2 text-xs font-semibold text-[#829389]">
              <Check size={15} className="text-[#63a775]" /> A simpler way to
              keep track
            </p>
          </div>
          <div
            className="relative mx-auto w-full max-w-xl lg:ml-auto"
            aria-label="Illustration of a monitor dashboard"
          >
            <div
              className="absolute -inset-5 rotate-3 rounded-[2rem] bg-[#cce8ca]/55"
              aria-hidden="true"
            />
            <div className="relative overflow-hidden rounded-[1.5rem] border border-white bg-white shadow-[0_25px_80px_-30px_rgba(24,76,54,0.3)]">
              <div className="flex items-center justify-between border-b border-[#e9eee9] px-6 py-5">
                <div className="flex items-center gap-2 text-sm font-extrabold">
                  <span className="flex size-7 items-center justify-center rounded-lg bg-[#153a33] text-[#b7eeaa]">
                    <Activity size={15} />
                  </span>{" "}
                  PulseGuard
                </div>
                <span className="rounded-full bg-[#f0f5ef] px-3 py-1 text-[10px] font-semibold text-[#728578]">
                  Preview
                </span>
              </div>
              <div className="bg-[#fafcf9] p-6 sm:p-8">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#8a9c8e]">
                      OVERVIEW
                    </p>
                    <h2 className="mt-2 text-xl font-extrabold tracking-tight">
                      Your monitors
                    </h2>
                  </div>
                  <span className="rounded-lg bg-[#153a33] px-3 py-2 text-[10px] font-bold text-white">
                    + New monitor
                  </span>
                </div>
                <div className="mt-6 rounded-2xl border border-[#e8eee7] bg-white p-5">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="flex size-10 items-center justify-center rounded-xl bg-[#eff6ef] text-[#5d9a70]">
                        <Globe2 size={18} />
                      </span>
                      <div>
                        <p className="text-sm font-bold">Example website</p>
                        <p className="mt-1 text-xs text-[#9aaba0]">
                          example.com
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-[#e8f7e9] px-3 py-1.5 text-[10px] font-bold text-[#4a9860]">
                      &#9679; &nbsp;UP
                    </span>
                  </div>
                  <div
                    className="mt-7 flex h-10 items-end gap-1"
                    aria-hidden="true"
                  >
                    {Array.from({ length: 40 }, (_, i) => (
                      <span
                        key={i}
                        className="flex-1 rounded-sm bg-[#bce6b6]"
                        style={{ height: `${42 + ((i * 17) % 49)}%` }}
                      />
                    ))}
                  </div>
                  <div className="mt-4 flex justify-between text-[10px] text-[#a2afa5]">
                    <span>Recent checks</span>
                    <span>Illustrative data</span>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-[#e8eee7] bg-white p-4">
                    <p className="text-[10px] font-semibold text-[#9aaba0]">
                      STATUS
                    </p>
                    <p className="mt-2 text-sm font-bold text-[#43865a]">
                      Available
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#e8eee7] bg-white p-4">
                    <p className="text-[10px] font-semibold text-[#9aaba0]">
                      LATEST CHECK
                    </p>
                    <p className="mt-2 text-sm font-bold">Just now</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="how-it-works"
        className="mx-auto max-w-7xl px-6 py-20 sm:px-10 lg:px-16 lg:py-28"
      >
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#75a681]">
              Simple by design
            </p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
              A little clarity goes a long way.
            </h2>
          </div>
          <p className="max-w-xs text-sm leading-6 text-[#829389]">
            Everything you need to start keeping a closer eye on your websites.
          </p>
        </div>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {features.map(({ icon: Icon, number, title, description }) => (
            <article
              key={number}
              className="rounded-2xl border border-[#e3ebe1] bg-white p-7"
            >
              <div className="flex items-center justify-between">
                <span className="flex size-11 items-center justify-center rounded-xl bg-[#edf6eb] text-[#57966a]">
                  <Icon size={21} />
                </span>
                <span className="text-xs font-bold text-[#becac0]">
                  {number}
                </span>
              </div>
              <h3 className="mt-8 text-base font-extrabold">{title}</h3>
              <p className="mt-3 text-sm leading-6 text-[#819187]">
                {description}
              </p>
            </article>
          ))}
        </div>
      </section>
      <section className="border-y border-[#e3ebe1] bg-[#eff5ed] dark:border-[#263f34] dark:bg-[#14261e]">
        <div className="mx-auto grid max-w-7xl gap-12 px-6 py-20 sm:px-10 md:grid-cols-2 lg:gap-24 lg:px-16 lg:py-24">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#75a681]">
              A better routine
            </p>
            <h2 className="mt-4 max-w-md text-3xl font-semibold leading-tight tracking-[-0.04em] sm:text-4xl">
              From a URL to a clearer picture.
            </h2>
            <p className="mt-5 max-w-md text-sm leading-7 text-[#667b70]">
              A straightforward workflow helps you understand the websites you
              manage, without digging through tools.
            </p>
          </div>
          <div className="space-y-7">
            {[
              {
                n: "01",
                title: "Add a website",
                text: "Give your monitor a name and enter its URL.",
              },
              {
                n: "02",
                title: "Run a check",
                text: "Check the website and see its latest response.",
              },
              {
                n: "03",
                title: "Review the results",
                text: "Return to your monitor to explore recent checks.",
              },
            ].map((step) => (
              <div key={step.n} className="flex gap-5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-[#bed5bd] text-xs font-bold text-[#558b64]">
                  {step.n}
                </span>
                <div>
                  <h3 className="font-extrabold">{step.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-[#819187]">
                    {step.text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-6 py-20 sm:px-10 lg:px-16 lg:py-28">
        <div className="grid gap-12 md:grid-cols-[1fr_1.2fr]">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#75a681]">
              Good to know
            </p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
              A few quick answers.
            </h2>
          </div>
          <div className="divide-y divide-[#e3ebe1] dark:divide-[#294638]">
            {[
              {
                q: "What is a monitor?",
                a: "A monitor represents a website URL you want to check. It keeps its latest result and recent check history together.",
              },
              {
                q: "What does a check tell me?",
                a: "A check records whether the request succeeded, its HTTP status when available, and how long it took.",
              },
              {
                q: "Can I check a website whenever I want?",
                a: "Yes. You can run a manual check and review its saved result from your account.",
              },
            ].map((item) => (
              <details key={item.q} className="group py-6 first:pt-0">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold marker:content-none">
                  {item.q}
                  <span className="text-xl font-normal text-[#75a681] group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-4 max-w-xl text-sm leading-7 text-[#819187]">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-6 pb-20 sm:px-10 lg:px-16">
        <div className="rounded-[2rem] bg-[#153a33] px-8 py-14 text-center text-white sm:px-14 sm:py-20">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-300">
            Ready when you are
          </p>
          <h2 className="mx-auto mt-5 max-w-2xl text-3xl font-semibold leading-tight tracking-[-0.04em] sm:text-5xl">
            Keep your websites a little closer.
          </h2>
          <p className="mx-auto mt-5 max-w-md text-sm leading-7 text-emerald-50/70">
            Create your PulseGuard account and give your websites a place to
            call home.
          </p>
          <Link
            href="/register"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#b7eeaa] px-6 py-3.5 text-sm font-extrabold text-[#153a33] transition hover:bg-[#d1f6c7]"
          >
            Get started <ArrowRight size={16} />
          </Link>
        </div>
      </section>
      <footer className="border-t border-[#e3ebe1]">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-8 text-xs text-[#8a9c8e] sm:flex-row sm:items-center sm:justify-between sm:px-10 lg:px-16">
          <span className="flex items-center gap-2 font-bold text-[#426353]">
            <Layers2 size={15} /> PulseGuard
          </span>
          <span>A little more clarity for the things you keep online.</span>
          <div className="flex gap-5">
            <Link href="/login" className="hover:text-[#153a33]">
              Sign in
            </Link>
            <Link href="/register" className="hover:text-[#153a33]">
              Get started
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
