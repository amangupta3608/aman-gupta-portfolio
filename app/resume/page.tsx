import { Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { caseStudies, changelog, education, profile, site, skillGroups, summary } from "@/data/portfolio";

export const metadata: Metadata = {
  title: "Resume",
  description: `Resume of ${profile.name}, ${profile.role}.`,
  alternates: { canonical: "/resume" },
};

// Mirrors public/Aman_Gupta_Resume.pdf: same sections, same order, same bullets.
const roles = changelog.filter((entry) => entry.kind === "role");
const projects = caseStudies.flatMap((study) => (study.resume ? [{ slug: study.slug, ...study.resume }] : []));

export default function ResumePage() {
  return (
    <main id="main" className="min-h-dvh bg-[#e9e7e0] py-10 print:bg-white print:py-0">
      <div className="mx-auto mb-6 flex max-w-[52rem] items-center justify-between px-6 print:hidden">
        <Link href="/" className="font-mono text-[0.8125rem] text-[#55544e] hover:text-[#121311]">
          ← aman.gupta
        </Link>
        <a
          href={profile.resumeUrl}
          download
          className="inline-flex h-10 items-center gap-2 rounded-full bg-[#121311] px-5 text-[0.8125rem] font-medium text-white transition-colors hover:bg-[#c2410c]"
        >
          <Download className="h-4 w-4" aria-hidden /> Download PDF
        </a>
      </div>

      <article className="mx-auto max-w-[52rem] bg-white px-6 py-10 text-[#121311] shadow-[0_20px_60px_-30px_rgba(0,0,0,0.35)] print:max-w-none print:px-0 print:py-0 print:shadow-none sm:px-14 sm:py-12">
        <header className="border-b border-[#d9d7cf] pb-6">
          <h1 className="text-[2.125rem] font-semibold tracking-[-0.03em]">{profile.name}</h1>
          <p className="mt-1 text-[0.9375rem] text-[#c2410c]">{profile.role}</p>
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[0.71875rem] text-[#55544e]">
            <span>{profile.location}</span>
            <a href={`mailto:${profile.email}`}>{profile.email}</a>
            <a href={profile.githubUrl}>{profile.githubUrl.replace("https://", "")}</a>
            <a href={profile.linkedinUrl}>{profile.linkedinUrl.replace("https://", "")}</a>
            <a href={site.url}>{site.url.replace("https://", "")}</a>
          </p>
        </header>

        <Section title="Professional summary">
          <p className="text-[0.84375rem] leading-relaxed">{summary}</p>
        </Section>

        <Section title="Technical skills">
          <dl className="grid gap-1.5 text-[0.8125rem]">
            {skillGroups.map((group) => (
              <div key={group.label} className="grid gap-x-3 sm:grid-cols-[9.5rem_1fr]">
                <dt className="font-medium">{group.label}</dt>
                <dd className="text-[#2e2f2b]">{group.items.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section title="Work experience">
          {roles.map((role) => (
            <div key={role.version} className="break-inside-avoid">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-[0.90625rem] font-semibold">{role.title}</h3>
                <span className="font-mono text-[0.71875rem] text-[#55544e]">{role.period}</span>
              </div>
              <p className="text-[0.8125rem] text-[#55544e]">
                {role.org}
                {role.context ? ` · ${role.context}` : ""} · {role.location}
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-[0.8125rem] leading-relaxed">
                {role.changes.map((change) => (
                  <li key={change.text} className={change.highlight ? "font-semibold" : undefined}>
                    {change.text}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </Section>

        <Section title="Projects">
          <div className="space-y-4">
            {projects.map((project) => (
              <div key={project.slug} className="break-inside-avoid">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-[0.90625rem] font-semibold">{project.title}</h3>
                  <span className="font-mono text-[0.71875rem] text-[#55544e]">{project.stack.join(" · ")}</span>
                </div>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-[0.8125rem] leading-relaxed">
                  {project.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Education">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-[0.90625rem] font-semibold">{education.degree}</h3>
            <span className="font-mono text-[0.71875rem] text-[#55544e]">{education.period}</span>
          </div>
          <p className="text-[0.8125rem] text-[#55544e]">
            {education.school} · CGPA {education.cgpa}
          </p>
        </Section>
      </article>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-7">
      <h2 className="mb-3 font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-[#c2410c]">{title}</h2>
      {children}
    </section>
  );
}
