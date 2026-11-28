import type { Metadata } from "next";
import { appOrigin, brand } from "@/src/config/brand";
import { PostHogProvider } from "@/components/posthog-provider";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(appOrigin()),
  title: { default: brand.name, template: `%s · ${brand.name}` },
  description: brand.description,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh antialiased">
        <PostHogProvider>{children}</PostHogProvider>
      </body>
    </html>
  );
}
