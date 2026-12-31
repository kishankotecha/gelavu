import type { Metadata } from "next";
import { Suspense } from "react";
import { Big_Shoulders, Instrument_Sans, Space_Grotesk, Unbounded } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { ToastProvider } from "@/components/ui/toast";
import { RealtimeNotificationsProvider } from "@/components/common/RealtimeNotificationsProvider";
import { SupportChatWidget } from "@/features/support/SupportChatWidget";
import { PwaRegistrar } from "@/components/common/PwaRegistrar";
import { siteConfig } from "@/config/site";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const unbounded = Unbounded({
  subsets: ["latin"],
  weight: ["800", "900"],
  variable: "--font-unbounded",
  display: "swap",
});

const shoulders = Big_Shoulders({
  subsets: ["latin"],
  weight: ["700", "800", "900"],
  variable: "--font-shoulders",
  display: "swap",
  adjustFontFallback: false,
});

const instrument = Instrument_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-instrument",
  display: "swap",
});

const rogenz = localFont({
  src: [
    {
      path: "../fonts/rogenz/Rogenz.otf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../fonts/rogenz/Rogenz.otf",
      weight: "700",
      style: "normal",
    },
    {
      path: "../fonts/rogenz/Rogenz.otf",
      weight: "900",
      style: "normal",
    },
  ],
  variable: "--font-rogenz",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} | Tournament Management Software & City Circuit`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: [...siteConfig.keywords],
  authors: [{ name: siteConfig.author }],
  creator: siteConfig.author,
  publisher: siteConfig.name,
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: siteConfig.url,
    title: `${siteConfig.name} | ${siteConfig.headline}`,
    description: siteConfig.description,
    siteName: siteConfig.name,
    images: [
      {
        url: "/images/hero/hero-smash.jpg",
        width: 1200,
        height: 630,
        alt: "Gelavu Tournament SaaS Platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name} - ${siteConfig.tagline}`,
    description: siteConfig.description,
    images: ["/images/hero/hero-smash.jpg"],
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
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        "name": siteConfig.name,
        "applicationCategory": "SportsApplication",
        "operatingSystem": "Web, iOS, Android",
        "description": siteConfig.description,
        "offers": {
          "@type": "Offer",
          "price": "0",
          "priceCurrency": "INR",
        },
      },
      {
        "@type": "SportsOrganization",
        "name": siteConfig.name,
        "url": siteConfig.url,
        "sport": "Badminton",
        "description": siteConfig.description,
        "address": {
          "@type": "PostalAddress",
          "addressLocality": siteConfig.city,
          "addressCountry": "IN",
        },
      },
    ],
  };

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${spaceGrotesk.variable} ${rogenz.variable} ${unbounded.variable} ${shoulders.variable} ${instrument.variable}`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body suppressHydrationWarning className="font-sans antialiased min-h-screen bg-[#06070a] text-[#eef0f3]">
        <ToastProvider>
          <PwaRegistrar />
          <RealtimeNotificationsProvider />
          <SupportChatWidget />
          <div className="flex min-h-screen flex-col bg-[#06070a]">
            <Suspense fallback={<div className="h-16 w-full" />}>
              <Navbar />
            </Suspense>
            <main className="flex-1">{children}</main>
          </div>
        </ToastProvider>
      </body>
    </html>
  );
}
