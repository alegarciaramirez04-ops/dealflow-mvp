import Script from "next/script";
import type { Metadata } from "next";
import { Space_Grotesk, Instrument_Serif } from "next/font/google";

import { siteDescription, siteName, siteTitle, siteUrl } from "@/lib/site-config";

import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-sans"
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display"
});

const plausibleDomain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN?.trim();
const plausibleScriptSrc =
  process.env.NEXT_PUBLIC_PLAUSIBLE_SCRIPT_SRC?.trim() || "https://plausible.io/js/script.js";
const plausibleConfigured = Boolean(plausibleDomain && /^[a-z0-9.-]+$/i.test(plausibleDomain));

export const metadata: Metadata = {
  title: siteTitle,
  description: siteDescription,
  metadataBase: new URL(siteUrl),
  applicationName: siteName,
  keywords: [
    "real estate deal analyzer",
    "rental property calculator",
    "house hack calculator",
    "real estate SaaS",
    "property investment analysis",
    "DealFlow"
  ],
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    url: siteUrl,
    siteName,
    type: "website",
    images: []
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    images: []
  },
  alternates: {
    canonical: "/"
  }
};

export default function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${spaceGrotesk.variable} ${instrumentSerif.variable}`}>
        {children}
        {plausibleConfigured ? (
          <Script
            defer
            data-domain={plausibleDomain}
            src={plausibleScriptSrc}
          />
        ) : null}
      </body>
    </html>
  );
}
