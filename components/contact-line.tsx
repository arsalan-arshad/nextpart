import { contactEmail, githubUrl } from "@/src/config/brand";

/** Contact route for privacy requests: the configured address, or GitHub issues if none is set. */
export function ContactLine() {
  const email = contactEmail();
  return email ? (
    <a href={`mailto:${email}`} className="underline underline-offset-4">
      {email}
    </a>
  ) : (
    <a
      href={`${githubUrl()}/issues`}
      rel="noopener noreferrer"
      className="underline underline-offset-4"
    >
      the issues page on GitHub
    </a>
  );
}
