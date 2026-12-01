import type { Metadata, Viewport } from "next";
import { appOrigin, brand } from "@/src/config/brand";
import { ogImage } from "@/src/lib/og-meta";
import { themeInitScript } from "@/src/lib/theme";
import { PostHogProvider } from "@/components/posthog-provider";
import "@fontsource-variable/bricolage-grotesque";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f6fa" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0f1f" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(appOrigin()),
  title: { default: brand.name, template: `%s · ${brand.name}` },
  description: brand.description,
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
      ? { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION }
      : undefined,
  },
  openGraph: {
    type: "website",
    siteName: brand.name,
    title: brand.name,
    description: brand.description,
    images: [ogImage("/og/default", `${brand.name}: ${brand.tagline}`)],
  },
  twitter: {
    card: "summary_large_image",
    images: [`${appOrigin()}/og/default`],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-dvh antialiased">
        <PostHogProvider>{children}</PostHogProvider>
      </body>
    </html>
  );
}
