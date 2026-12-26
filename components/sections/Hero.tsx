import { ArrowDown, ArrowRight, FileText } from "lucide-react";
import { FaGithub, FaLinkedinIn } from "react-icons/fa";

import { Terminal } from "@/components/sections/Terminal";
import { HeroScene } from "@/components/shared/HeroScene";
import { HeroSceneStill } from "@/components/shared/HeroSceneStill";
import { brandStyle, ToolIcon } from "@/components/shared/ToolIcon";
import { changelog, dailyDrivers, profile } from "@/data/portfolio";

const delay = (ms: number) => ({ animationDelay: `${ms}ms` });

export function Hero() {
  const current = changelog[0];

  return (
    <section id="top" className="relative overflow-clip">
      <div aria-hidden className="blueprint pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_30%,black,transparent)]" />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 right-[-10%] h-[38rem] w-[38rem] rounded-full bg-accent/[0.09] blur-[120px]"
      />

      <div className="shell relative grid items-center gap-14 pb-64 pt-12 sm:pt-16 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12 lg:pb-[17.5rem] lg:pt-20">
        <div>
          <div className="rise flex flex-wrap items-center gap-x-3 gap-y-2" style={delay(0)}>
            <span className="eyebrow text-fg">{profile.role}</span>
            <span aria-hidden className="h-3 w-px bg-line-strong" />
            <span className="eyebrow">{profile.location}</span>
          </div>

          {/* Two lines. "I make shipping" is ~6.8em wide, so the size tracks the column to keep it on one line. */}
          <h1
            className="display rise mt-7 text-[clamp(2.4rem,12.4vw,6rem)] lg:text-[clamp(4rem,6.6vw,5.5rem)]"
            style={delay(60)}
          >
            I make shipping{" "}
            <br />
            feel <span className="serif text-[1.08em] text-accent">boring.</span>
          </h1>

          <p className="rise mt-8 max-w-[34rem] text-[17px] leading-[1.65] text-muted sm:text-lg" style={delay(140)}>
            I automate deployments and access on GitLab CI and AWS, most recently cutting a ~9-hour deploy cycle to
            30–40 minutes.
          </p>

          <div className="rise mt-8 flex flex-col gap-3 sm:flex-row sm:items-center" style={delay(200)}>
            <a
              href="#work"
              data-magnetic
              className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-fg px-6 text-[15px] font-medium text-bg transition-colors hover:bg-accent hover:text-accent-fg"
            >
              See the projects
              <ArrowDown className="h-4 w-4 transition-transform group-hover:translate-y-0.5" aria-hidden />
            </a>
            <a
              href={profile.resumeUrl}
              target="_blank"
              rel="noopener"
              data-magnetic
              data-cursor-label="open"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-line-strong px-6 text-[15px] font-medium text-fg transition-colors hover:border-fg"
            >
              <FileText className="h-4 w-4" aria-hidden /> Resume
            </a>
            <div className="flex items-center justify-center gap-1 sm:ml-1">
              <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="inline-flex h-11 w-11 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-fg">
                <FaGithub className="h-[18px] w-[18px]" aria-hidden />
              </a>
              <a href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="inline-flex h-11 w-11 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-fg">
                <FaLinkedinIn className="h-[18px] w-[18px]" aria-hidden />
              </a>
            </div>
          </div>

          <dl className="rise mt-12 grid max-w-xl grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3" style={delay(260)}>
            <div data-spotlight className="bg-bg p-4">
              <dt className="eyebrow">Now</dt>
              <dd className="mt-1.5 text-sm text-fg">{current.org}</dd>
            </div>
            <div data-spotlight className="bg-bg p-4">
              <dt className="eyebrow">Client</dt>
              <dd className="mt-1.5 text-sm text-fg">{current.context?.replace("Client: ", "")}</dd>
            </div>
            <div data-spotlight className="col-span-2 bg-bg p-4 sm:col-span-1">
              <dt className="eyebrow">Focus</dt>
              <dd className="mt-1.5 text-sm text-fg">CI/CD · Access · Monitoring</dd>
            </div>
          </dl>
        </div>

        <div className="rise relative min-w-0" style={delay(180)}>
          {/* The infrastructure the terminal drives: a board under it, its front half below the terminal. */}
          <HeroScene className="-bottom-[58%] -inset-x-[10%] top-[52%] [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,black_14%),linear-gradient(to_top,transparent,black_16%)] lg:-bottom-[61%] lg:-left-[37%] lg:-right-[54%] lg:top-[31%]">
            <HeroSceneStill />
          </HeroScene>
          <div className="relative">
            <p className="mb-3 hidden items-center justify-end gap-2 font-mono text-[11px] text-muted lg:flex">
              This terminal works. Go on, type something
              <ArrowRight className="h-3.5 w-3.5 rotate-90 text-accent" aria-hidden />
            </p>
            <Terminal />
          </div>
        </div>
      </div>

      <div className="border-y border-line bg-raised/60">
        <div className="shell flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:gap-8">
          <p className="eyebrow shrink-0">Daily drivers</p>
          <ul className="flex flex-wrap items-center gap-x-7 gap-y-3">
            {dailyDrivers.map((tool) => (
              <li
                key={tool}
                style={brandStyle(tool)}
                className="group flex items-center gap-2 text-sm text-muted transition-colors duration-200 hover:text-fg"
              >
                <ToolIcon
                  name={tool}
                  className="h-4 w-4 text-fg/80 transition-[color,scale] duration-200 group-hover:scale-110 group-hover:text-(--brand-light) dark:group-hover:text-(--brand-dark)"
                />
                {tool}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
