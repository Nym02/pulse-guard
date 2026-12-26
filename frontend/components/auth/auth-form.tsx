"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Manrope } from "next/font/google";
import { Activity, ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiUrl } from "@/lib/api";

type AuthFormProps = { mode: "login" | "register" };

const manrope = Manrope({ subsets: ["latin"] });
export function AuthForm({ mode }: AuthFormProps) {
  const isRegister = mode === "register";
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const credentials = {
      email: String(formData.get("email") ?? "").trim(),
      password: String(formData.get("password") ?? ""),
    };
    if (isRegister && name.length < 2) {
      setFieldErrors({ name: "Name must contain at least 2 characters." });
      return;
    }

    setMessage("");
    setFieldErrors({});
    if (!apiUrl) {
      setMessage("The service is temporarily unavailable.");
      return;
    }
    setIsSubmitting(true);
    try {
      const response = await fetch(
        `${apiUrl}/api/v1/auth/${isRegister ? "register" : "login"}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(
            isRegister ? { name, ...credentials } : credentials,
          ),
        },
      );
      if (response.ok) {
        router.push(isRegister ? "/login" : "/dashboard");
        return;
      }

      const result: {
        error?: string;
        field?: string;
        details?: { field: string; message: string }[];
      } = await response.json();
      const errors: Record<string, string> = {};
      if (result.field && result.error) errors[result.field] = result.error;
      for (const detail of result.details ?? []) {
        if (["name", "email", "password"].includes(detail.field))
          errors[detail.field] ??= detail.message;
      }
      setFieldErrors(errors);
      if (Object.keys(errors).length === 0)
        setMessage(result.error || "Request failed. Please try again.");
    } catch {
      setMessage("Unable to connect. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputClass =
    "mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100";

  return (
    <main
      className={`${manrope.className} min-h-screen bg-[#f6f8f6] text-slate-900 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(480px,1fr)]`}
    >
      <section className="relative hidden min-h-screen flex-col overflow-hidden bg-[#102f2b] px-12 py-10 text-white lg:flex xl:px-20">
        <Link
          href="/"
          className="flex w-fit items-center gap-2.5 text-lg font-bold tracking-tight"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-400 text-[#102f2b]">
            <Activity size={20} strokeWidth={2.5} />
          </span>
          PulseGuard<span className="text-emerald-400">.</span>
        </Link>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-48 top-1/4 size-[34rem] rounded-full border border-white/10 shadow-[0_0_0_64px_rgba(255,255,255,0.02),0_0_0_128px_rgba(255,255,255,0.02)]"
        />
        <div className="relative my-auto max-w-lg py-16">
          <p className="mb-6 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
            <span className="size-2 rounded-full bg-emerald-400" /> Website
            monitoring, made clear
          </p>
          <h1 className="text-5xl font-semibold leading-[1.1] tracking-[-0.04em] xl:text-6xl">
            Know how your websites are doing.
          </h1>
          <p className="mt-6 max-w-md text-base leading-7 text-emerald-50/65">
            Keep an eye on your websites and see your latest check results, all
            in one place.
          </p>
          <div className="mt-12 rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium">Your websites</p>
                <p className="mt-1 text-xs text-emerald-50/55">
                  A clearer picture at a glance
                </p>
              </div>
              <span className="rounded-full bg-emerald-400/15 px-3 py-1.5 text-xs font-medium text-emerald-300">
                Monitor with confidence
              </span>
            </div>
            <div className="mt-5 flex items-center gap-1" aria-hidden="true">
              {Array.from({ length: 30 }, (_, index) => (
                <span
                  key={index}
                  className="h-7 flex-1 rounded-sm bg-emerald-400/75"
                />
              ))}
            </div>
          </div>
        </div>
        <p className="relative text-xs text-emerald-100/50">
          Made for the things you keep online.
        </p>
      </section>

      <section className="flex min-h-screen flex-col px-6 py-8 sm:px-12 lg:px-16">
        <Link
          href="/"
          className="flex w-fit items-center gap-2 text-lg font-bold tracking-tight text-[#102f2b] lg:hidden"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-[#102f2b] text-emerald-300">
            <Activity size={20} />
          </span>
          PulseGuard<span className="text-emerald-600">.</span>
        </Link>
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-14">
          <div className="mb-7 flex size-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800">
            <ShieldCheck size={23} />
          </div>
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">
            {isRegister ? "Get started" : "Welcome back"}
          </p>
          <h2 className="text-3xl font-semibold tracking-[-0.04em] text-slate-950 sm:text-4xl">
            {isRegister ? "Create your account" : "Sign in to PulseGuard"}
          </h2>
          <p className="mt-3 text-sm leading-6 text-slate-500">
            {isRegister
              ? "Set up your account and start keeping an eye on your websites."
              : "Enter your details to access your monitoring dashboard."}
          </p>
          <form className="mt-9 space-y-5" onSubmit={handleSubmit}>
            {isRegister && (
              <div>
                <label
                  htmlFor="name"
                  className="text-sm font-medium text-slate-700"
                >
                  Name
                </label>
                <input
                  className={inputClass}
                  id="name"
                  name="name"
                  type="text"
                  placeholder="Your name"
                  autoComplete="name"
                  required
                  maxLength={100}
                  aria-invalid={!!fieldErrors.name}
                  aria-describedby={fieldErrors.name ? "name-error" : undefined}
                />
                {fieldErrors.name && (
                  <p
                    id="name-error"
                    role="alert"
                    className="mt-2 text-xs text-red-700"
                  >
                    {fieldErrors.name}
                  </p>
                )}
              </div>
            )}
            <div>
              <label
                htmlFor="email"
                className="text-sm font-medium text-slate-700"
              >
                Email address
              </label>
              <input
                className={inputClass}
                id="email"
                name="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                required
                maxLength={254}
                aria-invalid={!!fieldErrors.email}
                aria-describedby={fieldErrors.email ? "email-error" : undefined}
              />
              {fieldErrors.email && (
                <p
                  id="email-error"
                  role="alert"
                  className="mt-2 text-xs text-red-700"
                >
                  {fieldErrors.email}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="password"
                className="text-sm font-medium text-slate-700"
              >
                Password
              </label>
              <input
                className={inputClass}
                id="password"
                name="password"
                type="password"
                placeholder="Enter your password"
                autoComplete={isRegister ? "new-password" : "current-password"}
                required
                minLength={isRegister ? 6 : undefined}
                maxLength={128}
                aria-invalid={!!fieldErrors.password}
                aria-describedby={
                  fieldErrors.password
                    ? "password-error"
                    : isRegister
                      ? "password-hint"
                      : undefined
                }
              />
              {fieldErrors.password ? (
                <p
                  id="password-error"
                  role="alert"
                  className="mt-2 text-xs text-red-700"
                >
                  {fieldErrors.password}
                </p>
              ) : (
                isRegister && (
                  <p id="password-hint" className="mt-2 text-xs text-slate-500">
                    Use at least 6 characters.
                  </p>
                )
              )}
            </div>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-12 w-full rounded-xl bg-[#123b33] text-sm font-semibold text-white hover:bg-[#1c5145]"
            >
              {isSubmitting
                ? isRegister
                  ? "Creating account..."
                  : "Signing in..."
                : isRegister
                  ? "Create account"
                  : "Sign in"}
              <ArrowRight size={16} />
            </Button>
            {message && (
              <p
                role="alert"
                className="rounded-xl bg-red-50 p-3 text-sm text-red-800"
              >
                {message}
              </p>
            )}
          </form>
          <p className="mt-8 text-center text-sm text-slate-500">
            {isRegister
              ? "Already have an account? "
              : "Don't have an account? "}
            <Link
              href={isRegister ? "/login" : "/register"}
              className="font-semibold text-emerald-800 underline-offset-4 hover:underline"
            >
              {isRegister ? "Sign in" : "Create one"}
            </Link>
          </p>
        </div>
        <p className="text-center text-xs text-slate-400">
          PulseGuard · Website monitoring
        </p>
      </section>
    </main>
  );
}
