import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { StrategyReportView } from "@/components/StrategyReportView";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ slug: string }>;
}

export const instant = false;

export async function generateStaticParams() {
  const strategies = await db.getStrategies({ includeDrafts: true });
  return strategies.map((s) => ({
    slug: s.slug,
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const strategy = await db.getStrategyBySlug(slug);

  if (!strategy) {
    return {
      title: "Strategy Not Found — StratMarket by Elvaris Capital",
    };
  }

  if (strategy.visibilityStatus !== "PUBLIC") {
    const user = await getSession();
    if (!user || user.role !== "ADMIN") {
      return {
        title: "Strategy Not Found — StratMarket by Elvaris Capital",
      };
    }
  }

  return {
    title: `${strategy.name} (${strategy.id}) — Free Strategy Research & Backtest`,
    description: `${strategy.description} Free quantitative research report by Elvaris Capital. Backtested metrics: Net Return +${strategy.metrics.netReturn}%, Max Drawdown ${strategy.metrics.maxDrawdown}%, Win Rate ${strategy.metrics.winRate}%, Profit Factor ${strategy.metrics.profitFactor}, Sharpe Ratio ${strategy.metrics.sharpeRatio}. For research and educational purposes.`,
    alternates: {
      canonical: `https://stratmarket.elvariscapital.in/strategies/${strategy.slug}`,
    },
    openGraph: {
      title: `${strategy.name} (${strategy.id}) — Free Strategy Research | StratMarket`,
      description: `${strategy.description} Free quantitative metrics & live chart overlays by Elvaris Capital.`,
      url: `https://stratmarket.elvariscapital.in/strategies/${strategy.slug}`,
    },
  };
}

export default async function StrategyReportPage({ params }: Props) {
  await connection();
  const { slug } = await params;
  const strategy = await db.getStrategyBySlug(slug);

  if (!strategy) {
    notFound();
  }

  if (strategy.visibilityStatus !== "PUBLIC") {
    const user = await getSession();
    if (!user || user.role !== "ADMIN") {
      notFound();
    }
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: `${strategy.name} (${strategy.id}) Quantitative Performance Report`,
    description: strategy.description,
    author: {
      "@type": "Organization",
      name: "Elvaris Capital",
      url: "https://elvariscapital.in",
    },
    publisher: {
      "@type": "Organization",
      name: "Elvaris Capital",
      url: "https://elvariscapital.in",
    },
  };

  return (
    <div className="page" id="p-strategy-report" style={{ minHeight: "100vh" }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Suspense fallback={<div style={{ minHeight: "60vh", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--mut)" }}>Loading performance report...</div>}>
        <StrategyReportView strategy={strategy} />
      </Suspense>
    </div>
  );
}
