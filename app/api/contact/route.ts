import { NextResponse } from "next/server";

import { profile } from "@/data/portfolio";
import { contactSchema } from "@/lib/validations";

/** Best-effort per-instance rate limit: 5 messages per IP per 10 minutes. */
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 5;
const hits = new Map<string, number[]>();

function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((time) => now - time < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5_000) hits.clear();
  return recent.length > LIMIT;
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(ip)) {
    return NextResponse.json({ error: "Too many messages. Try again in a few minutes." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid form submission." }, { status: 400 });
  }

  // Bots fill the hidden field. Pretend it worked so they don't retry.
  if (parsed.data.website) return NextResponse.json({ ok: true }, { status: 202 });

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  const to = process.env.CONTACT_TO_EMAIL ?? profile.email;

  if (!apiKey || !from) {
    return NextResponse.json(
      { error: "The mail relay isn't configured on this deployment.", fallback: `mailto:${profile.email}` },
      { status: 503 },
    );
  }

  const { name, email, topic, message } = parsed.data;
  const safe = { name: escapeHtml(name), email: escapeHtml(email), topic: escapeHtml(topic), message: escapeHtml(message) };

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: email,
        subject: `[portfolio] ${topic} — ${name.replace(/[\r\n]+/g, " ")}`,
        text: `Name: ${name}\nEmail: ${email}\nTopic: ${topic}\n\n${message}`,
        html: `<div style="font-family:ui-sans-serif,system-ui,sans-serif;line-height:1.6;color:#111">
  <h2 style="margin:0 0 12px">New portfolio message</h2>
  <p><strong>Name:</strong> ${safe.name}<br/><strong>Email:</strong> ${safe.email}<br/><strong>Topic:</strong> ${safe.topic}</p>
  <p style="white-space:pre-wrap">${safe.message}</p>
</div>`,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      console.error("contact: resend responded", response.status, await response.text());
      return NextResponse.json({ error: "The mail relay rejected the message. Please email me directly." }, { status: 502 });
    }

    return NextResponse.json({ ok: true }, { status: 202 });
  } catch (error) {
    console.error("contact: send failed", error);
    return NextResponse.json({ error: "Couldn't reach the mail relay. Please email me directly." }, { status: 502 });
  }
}
