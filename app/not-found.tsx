import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="blueprint flex min-h-dvh items-center justify-center px-5">
      <div className="w-full max-w-xl overflow-hidden rounded-xl bg-console font-mono text-[0.8125rem] ring-1 ring-console-line">
        <div className="border-b border-console-line bg-console-raised px-4 py-2.5 text-[0.6875rem] text-console-muted">aman@portfolio:~</div>
        <div className="space-y-1.5 p-5 leading-relaxed">
          <p>
            <span className="text-console-ok">$</span> <span className="text-console-fg">curl -I $REQUEST_URI</span>
          </p>
          <p className="text-red-400">HTTP/2 404 Not Found</p>
          <p className="text-console-muted">This route isn&apos;t deployed. No alerts fired, nobody got paged.</p>
          <p className="pt-3">
            <span className="text-console-ok">$</span>{" "}
            <Link href="/" className="text-console-accent underline underline-offset-4">
              cd ~
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
