/**
 * Mailer port. Domain code and Auth.js adapters depend on this interface, never
 * on a vendor SDK, so the provider (Resend, Brevo, Postmark) stays swappable.
 */
export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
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
