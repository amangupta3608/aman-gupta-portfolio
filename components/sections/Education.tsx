import { Card } from "@/components/ui/card";
import { education } from "@/data/portfolio";

export function Education() {
  return (
    <section id="education" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <div className="mb-8 max-w-3xl sm:mb-10">
        <p className="mb-3 text-sm font-medium uppercase tracking-[0.24em] text-accent">Education / foundation</p>
        <h2 className="section-heading">Academic foundation</h2>
      </div>

      <Card className="rounded-lg p-5 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm uppercase leading-6 tracking-[0.18em] text-accent">{education.school}</p>
            <h3 className="mt-3 text-xl font-semibold text-ink sm:text-2xl">{education.degree}</h3>
          </div>
          <span className="rounded-full border border-line bg-paper-alt px-3 py-1.5 text-xs text-muted">{education.period}</span>
        </div>
        <p className="mt-5 text-base text-muted">{education.cgpa}</p>
      </Card>
    </section>
  );
}
