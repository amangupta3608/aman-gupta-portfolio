import type { Metadata } from "next";
import Link from "next/link";

import { PrintButton } from "@/app/resume/PrintButton";
import { caseStudies, changelog, education, profile, stack, summary } from "@/data/portfolio";

export const metadata: Metadata = {
  title: "Resume",
  description: `Resume of ${profile.name}, ${profile.role}.`,
  alternates: { canonical: "/resume" },
};

const roles = changelog.filter((entry) => entry.kind === "role");
const byUse = (used: (typeof stack)[number]["used"]) => stack.filter((item) => item.used === used).map((item) => item.name);

export default function ResumePage() {
  return (
    <main id="main" className="min-h-dvh bg-[#e9e7e0] py-10 print:bg-white print:py-0">
      <div className="mx-auto mb-6 flex max-w-[52rem] items-center justify-between px-6 print:hidden">
        <Link href="/" className="font-mono text-[13px] text-[#55544e] hover:text-[#121311]">
          ← aman.gupta
        </Link>
        <PrintButton />
      </div>

      <article className="mx-auto max-w-[52rem] bg-white px-10 py-12 text-[#121311] shadow-[0_20px_60px_-30px_rgba(0,0,0,0.35)] print:max-w-none print:px-0 print:py-0 print:shadow-none sm:px-14">
        <header className="border-b border-[#d9d7cf] pb-6">
          <h1 className="text-[34px] font-semibold tracking-[-0.03em]">{profile.name}</h1>
          <p className="mt-1 text-[15px] text-[#c2410c]">{profile.role}</p>
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11.5px] text-[#55544e]">
            <span>{profile.location}</span>
            <a href={`mailto:${profile.email}`}>{profile.email}</a>
            <a href={profile.githubUrl}>{profile.githubUrl.replace("https://", "")}</a>
            <a href={profile.linkedinUrl}>{profile.linkedinUrl.replace("https://", "")}</a>
          </p>
        </header>

        <Section title="Summary">
          <p className="text-[13.5px] leading-relaxed">{summary}</p>
        </Section>

        <Section title="Experience">
          {roles.map((role) => (
            <div key={role.version} className="break-inside-avoid">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-[14.5px] font-semibold">{role.title}</h3>
                <span className="font-mono text-[11.5px] text-[#55544e]">{role.period}</span>
              </div>
              <p className="text-[13px] text-[#55544e]">
                {role.org}
                {role.context ? ` · ${role.context}` : ""} · {role.location}
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] leading-relaxed">
                {role.changes.map((change) => (
                  <li key={change.text}>{change.text}</li>
                ))}
              </ul>
            </div>
          ))}
        </Section>

        <Section title="Projects">
          <div className="space-y-4">
            {caseStudies.map((study) => (
              <div key={study.slug} className="break-inside-avoid">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-[14.5px] font-semibold">{study.title}</h3>
                  <span className="font-mono text-[11.5px] text-[#55544e]">{study.stack.join(" · ")}</span>
                </div>
                <p className="mt-1 text-[13px] leading-relaxed">{study.summary}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Skills">
          <dl className="grid gap-1.5 text-[13px]">
            <div className="grid grid-cols-[8rem_1fr] gap-3">
              <dt className="text-[#55544e]">Production</dt>
              <dd>{byUse("production").join(", ")}</dd>
            </div>
            <div className="grid grid-cols-[8rem_1fr] gap-3">
              <dt className="text-[#55544e]">Projects</dt>
              <dd>{byUse("projects").join(", ")}</dd>
            </div>
            <div className="grid grid-cols-[8rem_1fr] gap-3">
              <dt className="text-[#55544e]">Also</dt>
              <dd>{byUse("toolkit").join(", ")}</dd>
            </div>
          </dl>
        </Section>

        <Section title="Education">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-[14.5px] font-semibold">{education.degree}</h3>
            <span className="font-mono text-[11.5px] text-[#55544e]">{education.period}</span>
          </div>
          <p className="text-[13px] text-[#55544e]">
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
      <h2 className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[#c2410c]">{title}</h2>
      {children}
    </section>
  );
}
