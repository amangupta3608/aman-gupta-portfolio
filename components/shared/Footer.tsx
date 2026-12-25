"use client";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line py-6">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-sm text-muted sm:flex-row sm:px-6 lg:px-8">
        <p>© {year} Aman Gupta. All rights reserved.</p>
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-ink transition-colors hover:border-accent/50 hover:text-accent"
        >
          Back to top
        </button>
      </div>
    </footer>
  );
}
