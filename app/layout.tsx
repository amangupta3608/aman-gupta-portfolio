import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";

import { BootScreen } from "@/components/shared/BootScreen";
import { CursorFX } from "@/components/shared/CursorFX";
import { ThemeProvider } from "@/components/shared/ThemeProvider";
import { profile, site } from "@/data/portfolio";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

const title = `${profile.name} — ${profile.role}`;

const personSchema = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  jobTitle: profile.role,
  email: `mailto:${profile.email}`,
  address: { "@type": "PostalAddress", addressLocality: profile.location, addressCountry: "IN" },
  url: site.url,
  sameAs: [profile.githubUrl, profile.linkedinUrl],
  knowsAbout: ["DevOps", "CI/CD", "Terraform", "Ansible", "HashiCorp Vault", "AWS", "Infrastructure as Code"],
  description: site.description,
};

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: title, template: `%s — ${profile.name}` },
  description: site.description,
  applicationName: profile.name,
  authors: [{ name: profile.name, url: site.url }],
  creator: profile.name,
  keywords: ["DevOps Engineer", "Cloud Engineer", "Terraform", "Ansible", "HashiCorp Vault", "AWS", "CI/CD", "Infrastructure as Code"],
  openGraph: {
    title,
    description: site.description,
    url: site.url,
    siteName: profile.name,
    locale: "en_US",
    type: "profile",
  },
  twitter: { card: "summary_large_image", title, description: site.description },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f1ec" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0b0a" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable}`}
    >
      <body className="antialiased">
        <a
          href="#main"
          className="fixed left-3 top-3 z-[200] -translate-y-20 rounded-md bg-accent px-3 py-2 text-sm font-medium text-accent-fg transition-transform focus:translate-y-0"
        >
          Skip to content
        </a>
        <ThemeProvider>
          <BootScreen />
          {children}
          <CursorFX />
        </ThemeProvider>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema) }} />
      </body>
    </html>
  );
}
