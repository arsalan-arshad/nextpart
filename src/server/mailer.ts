import { getEnv } from "@/src/server/env";

/**
 * Mailer port. Domain code and Auth.js adapters depend on this interface, never
 * on a vendor SDK, so the provider (Resend, Brevo, Postmark) stays swappable.
 */
export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
  headers?: Record<string, string>;
}

export interface Mailer {
  send(message: MailMessage): Promise<void>;
}

/** Development mailer: logs instead of sending. Never used in production. */
export const consoleMailer: Mailer = {
  async send(message) {
    console.info(`[mail:dev] to=${message.to} subject=${message.subject}\n${message.text}`);
  },
};

/** Resend over its HTTPS API (no SDK dependency). */
export function createResendMailer(apiKey: string, from: string): Mailer {
  return {
    async send(message) {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from,
          to: message.to,
          subject: message.subject,
          text: message.text,
          html: message.html,
          headers: message.headers,
        }),
      });
      if (!res.ok) {
        // Status only: the response body can echo the recipient.
        throw new Error(`Resend request failed with status ${res.status}`);
      }
    },
  };
}

/**
 * Resend when RESEND_API_KEY and EMAIL_FROM are set, otherwise the console mailer.
 * Production env validation already requires both, so production never falls back.
 */
export function getMailer(): Mailer {
  const env = getEnv();
  if (env.RESEND_API_KEY && env.EMAIL_FROM) {
    return createResendMailer(env.RESEND_API_KEY, env.EMAIL_FROM);
  }
  return consoleMailer;
}
