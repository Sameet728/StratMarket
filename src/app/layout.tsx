import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { TopProgressBar } from "@/components/TopProgressBar";
import { HeaderNav } from "@/components/HeaderNav";
import { DockNav } from "@/components/DockNav";
import { Footer } from "@/components/Footer";
import { PageTransitionWipe } from "@/components/PageTransitionWipe";
import { SpotlightCursor } from "@/components/SpotlightCursor";
import { SiteAnalyticsTracker } from "@/components/SiteAnalyticsTracker";
import { ToastProvider } from "@/components/ui/Toast";
import { PwaManager } from "@/components/PwaManager";
import { AppSplashScreen } from "@/components/AppSplashScreen";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#09090b",
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://stratmarket.elvariscapital.in"),
  manifest: "/manifest.webmanifest",
  applicationName: "StratMarket",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "StratMarket",
  },
  title: {
    default: "StratMarket — Free Trading Strategies, Live XAUUSD Signals & Quant Research",
    template: "%s | StratMarket by Elvaris Capital",
  },
  description:
    "Access 100% free algorithmic trading strategies, free live XAUUSD gold signals, audited Pine Script v5 backtest reports, and interactive charts for quantitative research and educational purposes. Built by Elvaris Capital.",
  keywords: [
    "free trading strategies",
    "free trading signals",
    "free gold signals",
    "free XAUUSD signals",
    "free Pine Script strategies",
    "quantitative trading research",
    "free algorithmic trading backtests",
    "trading research platform",
    "free forex signals research",
    "systematic trading models",
    "walk-forward optimization",
    "StratMarket",
    "Elvaris Capital",
    "elvariscapital.in",
  ],
  alternates: {
    canonical: "https://stratmarket.elvariscapital.in",
  },
  authors: [{ name: "Elvaris Capital", url: "https://elvariscapital.in" }],
  creator: "Elvaris Capital",
  publisher: "Elvaris Capital (https://elvariscapital.in)",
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
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://stratmarket.elvariscapital.in",
    siteName: "StratMarket by Elvaris Capital",
    title: "StratMarket — Free Trading Strategies, Live XAUUSD Signals & Quant Research",
    description:
      "100% free quantitative trading strategies, real-time XAUUSD signals, live interactive charts, and audited backtest reports for research and education.",
    images: [
      {
        url: "/icon-512.png",
        width: 512,
        height: 512,
        alt: "StratMarket by Elvaris Capital — Free Quantitative Trading Strategies & Signals",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "StratMarket — Free Trading Strategies & Live Signals Research",
    description:
      "Free Pine Script strategies, audited backtest reports, live XAUUSD charts, and real-time signals for quantitative research.",
    images: ["/icon-512.png"],
    creator: "@ElvarisCapital",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

const jsonLdData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://elvariscapital.in/#organization",
      name: "Elvaris Capital",
      url: "https://elvariscapital.in",
      email: "elvariscapital@gmail.com",
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: "elvariscapital@gmail.com",
      },
      logo: "https://stratmarket.elvariscapital.in/logo.png",
      sameAs: ["https://elvariscapital.in"],
      description:
        "Elvaris Capital is an institutional quantitative research and financial technology firm developing proprietary systematic trading algorithms, risk governance frameworks, and automated execution engines.",
    },
    {
      "@type": "SoftwareApplication",
      "@id": "https://stratmarket.elvariscapital.in/#product",
      name: "StratMarket",
      applicationCategory: "FinanceApplication",
      operatingSystem: "Web",
      isAccessibleForFree: true,
      url: "https://stratmarket.elvariscapital.in",
      description:
        "Free quantitative trading strategy marketplace and signal research platform by Elvaris Capital offering XAUUSD Pine Script strategies, audited backtest reports, and live charts for educational and research purposes.",
      publisher: {
        "@id": "https://elvariscapital.in/#organization",
      },
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
        availability: "https://schema.org/InStock",
      },
    },
    {
      "@type": "WebSite",
      "@id": "https://stratmarket.elvariscapital.in/#website",
      url: "https://stratmarket.elvariscapital.in",
      name: "StratMarket by Elvaris Capital",
      publisher: {
        "@id": "https://elvariscapital.in/#organization",
      },
      potentialAction: {
        "@type": "SearchAction",
        target: "https://stratmarket.elvariscapital.in/market?q={search_term_string}",
        "query-input": "required name=search_term_string",
      },
    },
  ],
};

const sansFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
  weight: ["300", "400", "500", "600", "700", "800"],
});

const monoFont = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${sansFont.variable} ${monoFont.variable}`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdData) }}
        />
      </head>
      <body className={`${sansFont.className} antialiased`}>
        <SpotlightCursor />
        <PageTransitionWipe />
        <div className="fx" aria-hidden="true">
          <i className="a1" />
          <i className="a2" />
        </div>
        <TopProgressBar />
        <ToastProvider>
          <AppSplashScreen />
          <PwaManager />
          <Suspense fallback={null}>
            <SiteAnalyticsTracker />
          </Suspense>
          <Suspense fallback={null}>
            <HeaderNav />
          </Suspense>
          <main>{children}</main>
          <Footer />
          <Suspense fallback={null}>
            <DockNav />
          </Suspense>
        </ToastProvider>
      </body>
    </html>
  );
}
