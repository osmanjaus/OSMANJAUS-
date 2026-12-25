import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "@/components/site/Icons";
import { PageHero } from "@/components/site/PageHero";
import { contactSchema, sendContactMessage } from "@/lib/newsletter.functions";
import { abs, breadcrumbLd, orgId, originFrom, pageHead } from "@/lib/seo";
import { SITE } from "@/lib/site";

const TITLE = "Contact Osmanjaus — Write to the Editor";
const DESC = `Write to ${SITE.name}: send a message to editor ${SITE.founder} about stories, corrections, collaborations or feedback, or email ${SITE.email}.`;

export const Route = createFileRoute("/contact")({
  staticData: { sitemap: true },
  head: ({ matches }) => {
    const o = originFrom(matches);
    return pageHead({
      origin: o,
      path: "/contact",
      title: TITLE,
      description: DESC,
      jsonLd: [
        { "@context": "https://schema.org", "@type": "ContactPage", url: abs(o, "/contact"), name: TITLE, description: DESC, about: { "@id": orgId(o) } },
        breadcrumbLd(o, [{ name: "Home", path: "/" }, { name: "Contact", path: "/contact" }]),
      ],
    });
  },
  component: Contact,
});

type Field = "name" | "email" | "subject" | "message";
const fieldClass =
  "mt-1 w-full rounded-xl border border-input bg-card px-4 py-3 text-lg outline-none transition focus:border-brand focus:ring-2 focus:ring-ring/30 aria-[invalid=true]:border-destructive";

function Contact() {
  const send = useServerFn(sendContactMessage);
  const [values, setValues] = useState<Record<Field, string>>({ name: "", email: "", subject: "", message: "" });
  const [trap, setTrap] = useState("");
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [failMsg, setFailMsg] = useState("");

  const set = (k: Field) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setValues((v) => ({ ...v, [k]: e.target.value }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
  };

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = contactSchema.safeParse({ ...values, website: trap });
    if (!parsed.success) {
      const next: Partial<Record<Field, string>> = {};
      for (const issue of parsed.error.issues) {
        const k = issue.path[0] as Field;
        if (!next[k]) next[k] = issue.message === "Invalid email" ? "Check your email address." : issue.message;
      }
      setErrors(next);
      return;
    }
    setStatus("sending");
    try {
      const res = await send({ data: parsed.data });
      if (!res.ok) { setFailMsg(res.message); setStatus("failed"); return; }
      setStatus("sent");
      setValues({ name: "", email: "", subject: "", message: "" });
    } catch {
      setFailMsg("Your message could not be sent. Please email us directly.");
      setStatus("failed");
    }
  }

  return (
    <main id="main">
      <PageHero kicker="Write to us" lead="Get in" accent="touch">
        <p>Questions, corrections, collaborations or a few kind words — the editor reads every message.</p>
      </PageHero>
      <div className="container-editorial grid gap-12 pb-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <aside className="space-y-6 lg:border-r lg:border-rule lg:pr-12">
          <div>
            <p className="kicker text-[0.72rem] text-brand">Email</p>
            <a href={`mailto:${SITE.email}`} className="link-ink font-display text-2xl break-all">{SITE.email}</a>
          </div>
          <div>
            <p className="kicker text-[0.72rem] text-brand">Editor</p>
            <p className="font-display text-2xl">{SITE.founder}</p>
            <p className="text-lg text-muted-foreground">{SITE.founderTitle}, {SITE.name}</p>
          </div>
          <p className="text-lg text-foreground/80">For corrections, please include the link to the page and what should change.</p>
        </aside>

        <form onSubmit={onSubmit} noValidate className="space-y-5" aria-describedby="contact-status">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="c-name" className="text-lg font-semibold">Name</label>
              <input id="c-name" autoComplete="name" maxLength={100} value={values.name} onChange={set("name")} aria-invalid={!!errors.name} aria-describedby="c-name-err" className={fieldClass} />
              {errors.name && <p id="c-name-err" className="mt-1 text-base text-destructive">{errors.name}</p>}
            </div>
            <div>
              <label htmlFor="c-email" className="text-lg font-semibold">Email</label>
              <input id="c-email" type="email" inputMode="email" autoComplete="email" maxLength={254} value={values.email} onChange={set("email")} aria-invalid={!!errors.email} aria-describedby="c-email-err" className={fieldClass} />
              {errors.email && <p id="c-email-err" className="mt-1 text-base text-destructive">{errors.email}</p>}
            </div>
          </div>
          <div>
            <label htmlFor="c-subject" className="text-lg font-semibold">Subject <span className="font-normal text-muted-foreground">(optional)</span></label>
            <input id="c-subject" maxLength={150} value={values.subject} onChange={set("subject")} className={fieldClass} />
          </div>
          <div>
            <label htmlFor="c-message" className="text-lg font-semibold">Message</label>
            <textarea id="c-message" rows={7} maxLength={4000} value={values.message} onChange={set("message")} aria-invalid={!!errors.message} aria-describedby="c-message-err" className={fieldClass} />
            {errors.message && <p id="c-message-err" className="mt-1 text-base text-destructive">{errors.message}</p>}
          </div>
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} className="hidden" aria-hidden />
          <Button type="submit" variant="editorial" size="pill" disabled={status === "sending"}>
            {status === "sending" ? "Sending…" : "Send message"} <ArrowRight />
          </Button>
          <p id="contact-status" role="status" aria-live="polite" className="min-h-[1.5rem] text-lg">
            {status === "sent" && <span className="text-success">✓ Thank you — your message has been received.</span>}
            {status === "failed" && <span className="text-destructive">{failMsg}</span>}
          </p>
        </form>
      </div>
    </main>
  );
}
