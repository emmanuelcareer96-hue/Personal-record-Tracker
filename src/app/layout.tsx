import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/ui/toast";

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "https://personalrecordstracker.com";

export const viewport: Viewport = {
  themeColor: "#0f172a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Personal Records Tracker — All-in-One Daily, Weekly & Monthly Productivity Operating System",
    template: "%s | Personal Records Tracker",
  },
  description:
    "Log tasks, habits, time, money, and journal reflections in under 5 seconds. Get automated daily, weekly, and monthly rollups with zero spreadsheet formulas. Bank-grade PostgreSQL Row Level Security.",
  keywords: [
    "personal records tracker",
    "habit tracker",
    "time tracking app",
    "expense tracker",
    "daily rollup",
    "weekly summary",
    "monthly productivity review",
    "all in one personal dashboard",
    "notion alternative habit tracker",
    "privacy first life tracker",
  ],
  authors: [{ name: "Personal Records Tracker Team" }],
  creator: "Personal Records Tracker",
  publisher: "Personal Records Tracker",
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
  alternates: {
    canonical: siteUrl,
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "Personal Records Tracker",
    title: "Personal Records Tracker — All-in-One Daily, Weekly & Monthly Productivity Operating System",
    description:
      "Log tasks, habits, time, money, and reflections in under 5 seconds. Automated daily, weekly & monthly rollups, AI quick-add, and zero spreadsheet clutter.",
    images: [
      {
        url: `${siteUrl}/og-image.png`,
        width: 1200,
        height: 630,
        alt: "Personal Records Tracker Dashboard Preview",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Personal Records Tracker — All-in-One Productivity Operating System",
    description:
      "Log tasks, habits, time, money, and reflections in under 5 seconds. Automated daily, weekly & monthly rollups.",
    images: [`${siteUrl}/og-image.png`],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Personal Records",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon", sizes: "48x48", type: "image/png" },
    ],
    shortcut: ["/favicon.ico"],
    apple: [
      { url: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  },
  manifest: "/manifest.webmanifest",
  verification: {
    other: {
      "msvalidate.01": "CC0309D51C2FC224CBB2D7484079EDB7",
    },
  },
};

const jsonLdSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      "@id": `${siteUrl}/#software`,
      "name": "Personal Records Tracker",
      "description":
        "The all-in-one personal records and productivity operating system that unifies task tracking, habit tracking, time tracking, expense tracking, and structured journaling with automated daily, weekly, and monthly rollups.",
      "applicationCategory": "ProductivityApplication",
      "operatingSystem": "Web, iOS, Android, macOS, Windows",
      "url": siteUrl,
      "offers": [
        {
          "@type": "Offer",
          "name": "14-Day Free Trial",
          "price": "0",
          "priceCurrency": "USD",
          "description": "Full access free trial, no credit card required",
        },
        {
          "@type": "Offer",
          "name": "Solo Monthly",
          "price": "14",
          "priceCurrency": "USD",
          "billingDuration": "P1M",
        },
        {
          "@type": "Offer",
          "name": "Founder Annual",
          "price": "99",
          "priceCurrency": "USD",
          "billingDuration": "P1Y",
        },
        {
          "@type": "Offer",
          "name": "Lifetime License",
          "price": "199",
          "priceCurrency": "USD",
        },
      ],
      "featureList": [
        "Under 5-second keyboard and mobile quick-add",
        "Deterministic idempotent daily, weekly, and monthly rollups",
        "AI natural language quick-add multi-record parsing",
        "Multi-tenant collaborative team and family workspaces",
        "Live iCalendar feed synchronization (Google Calendar, Apple Calendar)",
        "PostgreSQL Row-Level Security bank-grade encryption",
        "RFC 4180 CSV export and import",
        "Incoming webhooks for Zapier, Make, and Apple Shortcuts",
      ],
      "aggregateRating": {
        "@type": "AggregateRating",
        "ratingValue": "4.9",
        "reviewCount": "128",
        "bestRating": "5",
        "worstRating": "1",
      },
    },
    {
      "@type": "Organization",
      "@id": `${siteUrl}/#organization`,
      "name": "Personal Records Tracker",
      "url": siteUrl,
      "logo": `${siteUrl}/icon.png`,
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      "url": siteUrl,
      "name": "Personal Records Tracker",
      "publisher": {
        "@id": `${siteUrl}/#organization`,
      },
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdSchema) }}
        />
      </head>
      <body className="min-h-screen bg-background text-foreground antialiased selection:bg-slate-200 dark:selection:bg-slate-800">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
