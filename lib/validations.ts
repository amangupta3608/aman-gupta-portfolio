import { z } from "zod";

// Zod 4 probes `new Function` to JIT its parsers. The site CSP forbids eval, so skip the probe entirely.
z.config({ jitless: true });

export const contactTopics = ["Full-time role", "Contract work", "Just saying hi"] as const;

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80, "Name is too long."),
  email: z.email("Please enter a valid email address.").max(160),
  topic: z.enum(contactTopics, "Pick a topic."),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters.")
    .max(4000, "Please keep it under 4,000 characters."),
  /** Honeypot. Real people never see or fill this field. */
  website: z.string().max(500).optional(),
});

export type ContactFormValues = z.infer<typeof contactSchema>;
