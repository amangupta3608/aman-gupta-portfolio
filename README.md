# aman.gupta: portfolio

[![ci](https://github.com/amangupta3608/aman-gupta-portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/amangupta3608/aman-gupta-portfolio/actions/workflows/ci.yml)

Portfolio of **Aman Gupta**, DevOps & Cloud Engineer. Live at **https://aman-gupta-portfolio.amangupta0213.workers.dev**.

The site is also a small case study in delivery. It is built, gated, containerised and deployed the way a production service should be, and it shows its own build metadata and health on the page.

## What's on the page

| Feature | Where it lives |
| --- | --- |
| Interactive terminal (`help`, `neofetch`, `git log`, `kubectl get skills`, `terraform plan`, …) with history and tab completion | `components/sections/Terminal.tsx`, `lib/terminal.ts` |
| "Break my cluster" playground: a simulated Kubernetes cluster in 3D. Kill nodes, push traffic, ship a commit through CI and watch it self-heal; the terminal drives it too (`kubectl get pods`, `chaos`, `git push`, `traffic 5k`) | `components/sections/Playground.tsx`, `components/playground/`, `lib/cluster/` |
| Live health check: real edge round-trip to `/api/health`, shown on the boot screen and the "This site" page | `components/shared/health.ts` |
| Project cards on the home page, each opening a case study page (`/projects/<slug>`) with a generated architecture diagram and decision records (ADRs) | `components/sections/Projects.tsx`, `app/projects/[slug]/page.tsx`, `components/shared/ArchitectureDiagram.tsx` |
| "This site" project page: a replay of the real CI jobs, build info, Lighthouse budgets, security headers | `app/projects/[slug]/page.tsx`, `components/sections/ShipPipeline.tsx` |
| ⌘K command palette | `components/shared/CommandPalette.tsx` |
| Printable resume generated from the same data | `app/resume/page.tsx` |

Every word on the site comes from **`data/portfolio.ts`**. Edit content there; the page, terminal, command palette and `/resume` all update together.

## Architecture

```mermaid
flowchart LR
  dev[git push] --> gha[GitHub Actions<br/>lint · typecheck · build]
  gha --> lh[Lighthouse CI<br/>budgets]
  gha --> docker[Docker build<br/>+ /api/health smoke test]
  dev --> cf[Cloudflare Workers Builds]
  cf --> edge[Cloudflare edge<br/>Worker + static assets + security headers]
  edge --> visitor((Visitor))
  visitor -- POST /api/contact --> fn[Worker route] --> resend[Resend]
```

- **Next.js 16** (App Router, Turbopack), **React 19.3**, **Tailwind CSS 4**, **Motion 15**, TypeScript 6.
- The home page, `/resume` and `/api/health` are prerendered to static files. The only server code is the contact form.
- No analytics, no cookies, no third-party scripts. The CSP allows `'self'` only.

## CI/CD

`.github/workflows/ci.yml` runs on every push and pull request:

1. **verify**: `npm ci` → `npm run lint` → `npm run typecheck` → `npm run build`
2. **lighthouse**: Lighthouse CI against the production build. It fails if performance drops below 95, or accessibility, best practices or SEO drop below 100 (`lighthouserc.json`).
3. **container**: builds the Docker image, runs it, and checks that `/api/health` reports the right commit and that the CSP header is present.

Deployment goes through Cloudflare Workers Builds: every push to `main` is built and deployed to Cloudflare Workers. The build reads `WORKERS_CI_COMMIT_SHA` and `WORKERS_CI_BRANCH`, so the boot screen, the "This site" page and `/api/health` show the deployed commit. Dependabot keeps npm packages, Actions and the base image current.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
npm run check        # lint + typecheck + production build
```

### Container

```bash
docker build --build-arg GIT_SHA=$(git rev-parse HEAD) -t portfolio .
docker run --rm -p 3000:3000 portfolio
curl localhost:3000/api/health
```

The image is a multi-stage build around Next.js standalone output. It runs as a non-root user and has a `HEALTHCHECK`.

### Environment

| Variable | Required | Purpose |
| --- | --- | --- |
| `RESEND_API_KEY` | for the contact form | Resend API key |
| `RESEND_FROM_EMAIL` | no | Sender. Defaults to Resend's shared `onboarding@resend.dev`, which only delivers to the Resend account's own email; set a verified-domain sender to deliver anywhere |
| `CONTACT_TO_EMAIL` | no | Inbox for tickets (defaults to the profile email) |

Copy [`.env.example`](.env.example) to `.env.local` for local runs, or pass the variables with `docker run -e`. On Cloudflare, add them to the Worker under **Settings → Variables and Secrets** (make `RESEND_API_KEY` a secret) and redeploy. Each message gets a ticket ID (`AG-XXXXXX`) in the subject, and replying to the email answers the sender. Without `RESEND_API_KEY`, the form returns `503` and the UI falls back to a `mailto:` link.

## Security

- Security headers (CSP, HSTS, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP) are set in `next.config.ts` for production builds.
- The contact API validates input with Zod, escapes user content before it goes into the email HTML, has a honeypot field, and is rate-limited per IP.
- Vulnerability reports: see [`/.well-known/security.txt`](public/.well-known/security.txt).
