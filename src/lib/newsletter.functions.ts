import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Enter your email address.")
  .max(254, "That email address is too long.")
  .email("That email address doesn't look right. Check it and try again.");

const subscribeInput = z.object({
  email: emailSchema,
  source: z.string().trim().max(80).default("website"),
  // Honeypot: real visitors never fill this hidden field.
  website: z.string().max(0).optional().or(z.literal("")),
});

export const subscribeToNewsletter = createServerFn({ method: "POST" })
  .validator((data: unknown) => subscribeInput.parse(data))
  .handler(async ({ data }) => {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { error } = await supabaseAdmin
        .from("newsletter_subscribers")
        .upsert({ email: data.email.toLowerCase(), source: data.source }, { onConflict: "email", ignoreDuplicates: true });
      if (error) {
        console.error("newsletter insert failed", error.message);
        return { ok: false as const, message: "Newsletter sign-ups are temporarily unavailable. Please try again later." };
      }
      return { ok: true as const };
    } catch {
      return { ok: false as const, message: "Newsletter sign-ups are temporarily unavailable. Please try again later." };
    }
  });

const contactInput = z.object({
  name: z.string().trim().min(1, "Please tell us your name.").max(100),
  email: emailSchema,
  subject: z.string().trim().max(150).optional().default(""),
  message: z.string().trim().min(10, "Your message should be at least 10 characters.").max(4000),
  website: z.string().max(0).optional().or(z.literal("")),
});
export const contactSchema = contactInput;

export const sendContactMessage = createServerFn({ method: "POST" })
  .validator((data: unknown) => contactInput.parse(data))
  .handler(async ({ data }) => {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { error } = await supabaseAdmin.from("contact_messages").insert({
        name: data.name,
        email: data.email.toLowerCase(),
        subject: data.subject || null,
        message: data.message,
      });
      if (error) {
        console.error("contact insert failed", error.message);
        return { ok: false as const, message: "Your message could not be sent. Please email us directly." };
      }
      return { ok: true as const };
    } catch {
      return { ok: false as const, message: "Your message could not be sent. Please email us directly." };
    }
  });
