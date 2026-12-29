"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowUpRight, Check, Copy, LoaderCircle, Send } from "lucide-react";
import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
import { FaGithub, FaLinkedinIn } from "react-icons/fa";

import { Reveal } from "@/components/shared/Reveal";
import { profile } from "@/data/portfolio";
import { cn } from "@/lib/utils";
import { contactSchema, contactTopics, type ContactFormValues } from "@/lib/validations";

type Outcome = { kind: "ok"; ticket?: string } | { kind: "error"; message: string; fallback?: string } | null;

export function Contact() {
  const [outcome, setOutcome] = React.useState<Outcome>(null);
  const [copied, setCopied] = React.useState(false);

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: { topic: contactTopics[0], website: "" },
  });

  const topic = useWatch({ control, name: "topic" });

  const onSubmit = async (values: ContactFormValues) => {
    setOutcome(null);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string; fallback?: string; ticket?: string };
      if (!response.ok) {
        setOutcome({ kind: "error", message: data.error ?? `Request failed (${response.status}).`, fallback: data.fallback });
        return;
      }
      setOutcome({ kind: "ok", ticket: data.ticket });
      reset({ topic: contactTopics[0], website: "", name: "", email: "", message: "" });
    } catch {
      setOutcome({ kind: "error", message: "Network error. Please email me directly.", fallback: `mailto:${profile.email}` });
    }
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };

  return (
    <section id="contact" className="relative scroll-mt-24 overflow-clip border-t border-line py-16 sm:py-20">
      <div aria-hidden className="blueprint pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_60%_60%_at_20%_40%,black,transparent)]" />
      <div className="shell relative grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-10">
        <Reveal className="lg:col-span-5">
          <p className="eyebrow flex items-center gap-3">
            <span className="text-accent">06</span>
            <span aria-hidden className="h-px w-8 bg-line-strong" />
            CONTACT
          </p>
          <h2 className="display mt-5 text-[clamp(2.75rem,6vw,5.25rem)]">
            Let&apos;s make your Fridays <span className="serif text-accent">quiet.</span>
          </h2>
          <p className="mt-6 max-w-md text-[1rem] leading-relaxed text-muted">
            Hiring for DevOps, platform, or cloud work? Open a ticket. It goes straight to my inbox.
          </p>

          <div className="mt-10 space-y-3">
            <div data-spotlight className="flex items-center justify-between gap-3 rounded-xl border border-line bg-bg p-2 pl-4">
              <a href={`mailto:${profile.email}`} className="truncate font-mono text-[0.875rem] text-fg hover:text-accent">
                {profile.email}
              </a>
              <button
                type="button"
                onClick={copyEmail}
                data-cursor-label="copy"
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-line px-3 text-[0.75rem] text-muted transition-colors hover:text-fg"
                aria-label="Copy email address"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-ok" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
                <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer" data-spotlight className="group flex items-center justify-between rounded-xl border border-line bg-bg px-4 py-3 text-[0.875rem] text-fg transition-colors hover:border-line-strong">
                <span className="flex items-center gap-2.5"><FaGithub className="h-4 w-4" aria-hidden /> GitHub</span>
                <ArrowUpRight className="h-4 w-4 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
              </a>
              <a href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer" data-spotlight className="group flex items-center justify-between rounded-xl border border-line bg-bg px-4 py-3 text-[0.875rem] text-fg transition-colors hover:border-line-strong">
                <span className="flex items-center gap-2.5"><FaLinkedinIn className="h-4 w-4" aria-hidden /> LinkedIn</span>
                <ArrowUpRight className="h-4 w-4 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
              </a>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.08} className="lg:col-span-6 lg:col-start-7">
          <form onSubmit={handleSubmit(onSubmit)} noValidate data-spotlight className="overflow-clip rounded-2xl border border-line bg-bg shadow-[0_30px_80px_-50px_rgba(0,0,0,0.5)]">
            <div className="flex items-center justify-between border-b border-line bg-raised px-5 py-3">
              <p className="font-mono text-[0.75rem] text-fg">New ticket</p>
              <p className="font-mono text-[0.6875rem] text-muted">POST /api/contact</p>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <fieldset>
                <legend className="mb-2 block text-[0.8125rem] font-medium text-fg">Topic</legend>
                <div className="flex flex-wrap gap-2">
                  {contactTopics.map((option) => (
                    <label
                      key={option}
                      className={cn(
                        "cursor-pointer rounded-full border px-3.5 py-1.5 text-[0.8125rem] transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent",
                        topic === option ? "border-fg bg-fg text-bg" : "border-line text-muted hover:border-line-strong hover:text-fg",
                      )}
                    >
                      <input
                        type="radio"
                        value={option}
                        checked={topic === option}
                        onChange={() => setValue("topic", option, { shouldValidate: true })}
                        className="sr-only"
                        name="topic"
                      />
                      {option}
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Name" error={errors.name?.message} htmlFor="name">
                  <input id="name" autoComplete="name" className="field" placeholder="Ada Lovelace" aria-invalid={!!errors.name} {...register("name")} />
                </Field>
                <Field label="Email" error={errors.email?.message} htmlFor="email">
                  <input id="email" type="email" autoComplete="email" className="field" placeholder="ada@company.com" aria-invalid={!!errors.email} {...register("email")} />
                </Field>
              </div>

              <Field label="Message" error={errors.message?.message} htmlFor="message">
                <textarea
                  id="message"
                  rows={5}
                  className="field resize-y"
                  placeholder="The role, the team, and the infrastructure problem you're trying to solve."
                  aria-invalid={!!errors.message}
                  {...register("message")}
                />
              </Field>

              <div aria-hidden className="absolute left-[-9999px] h-px w-px overflow-hidden">
                <label htmlFor="website">Website</label>
                <input id="website" tabIndex={-1} autoComplete="off" {...register("website")} />
              </div>

              <div className="flex flex-col-reverse gap-4 pt-1 sm:flex-row sm:items-center sm:justify-between">
                <p className="min-h-5 font-mono text-[0.75rem]" role="status" aria-live="polite">
                  {outcome?.kind === "ok" ? <span className="text-ok">
                      202 Accepted · {outcome.ticket ? `ticket ${outcome.ticket} opened.` : "ticket opened."} I&apos;ll reply by email.
                    </span> : null}
                  {outcome?.kind === "error" ? (
                    <span className="text-warn">
                      {outcome.message}{" "}
                      {outcome.fallback ? (
                        <a href={outcome.fallback} className="underline underline-offset-4">
                          Email me
                        </a>
                      ) : null}
                    </span>
                  ) : null}
                </p>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  data-magnetic
                  className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-fg px-6 text-[0.875rem] font-medium text-bg transition-colors hover:bg-accent hover:text-accent-fg disabled:opacity-60"
                >
                  {isSubmitting ? <LoaderCircle className="spin h-4 w-4" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
                  {isSubmitting ? "Sending…" : "Open ticket"}
                </button>
              </div>
            </div>
          </form>
        </Reveal>
      </div>
    </section>
  );
}

function Field({ label, error, htmlFor, children }: { label: string; error?: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-2 block text-[0.8125rem] font-medium text-fg">
        {label}
      </label>
      {children}
      {error ? <p className="mt-1.5 text-[0.75rem] text-warn">{error}</p> : null}
    </div>
  );
}
