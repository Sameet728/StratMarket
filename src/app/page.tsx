import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { TerrainCanvas } from "@/components/TerrainCanvas";
import { AnimatedStats } from "@/components/AnimatedStats";
import { IndexPreview } from "@/components/IndexPreview";

export const instant = false;

export const metadata: Metadata = {
  title: "Free Trading Strategies, Live XAUUSD Signals & Quant Research",
  description:
    "Explore 100% free quantitative trading strategies, free XAUUSD gold signals, audited Pine Script v5 backtests, and live interactive charts built for research and educational purposes.",
  alternates: {
    canonical: "https://stratmarket.elvariscapital.in/",
  },
};

const HOME_FAQS = [
  {
    q: "Are the trading strategies and live signals on StratMarket free?",
    a: "Yes. StratMarket provides free open access to verified quantitative trading strategies, research reports, live interactive XAUUSD charts, and real-time signal alerts with a free account.",
  },
  {
    q: "Are these signals meant for research and educational purposes?",
    a: "Yes. All strategies, backtest statistics, live chart overlays, and signals on StratMarket are published strictly for quantitative research, backtesting analysis, and educational purposes—not as financial or investment advice.",
  },
  {
    q: "What markets and strategy types are included?",
    a: "StratMarket focuses on systematic Pine Script v5 XAUUSD (Gold) M15 strategies engineered with strict 1:2 risk-reward profiles, walk-forward testing, and transparent drawdown metrics.",
  },
  {
    q: "How can I inspect all active strategies on a single chart?",
    a: "Sign in for free to open the combined All Strategies chart (/chart/all), where you can toggle individual models, spotlight trade zones, and monitor live positions in real time.",
  },
];

export default async function HomePage() {
  await connection();
  const strategies = await db.getStrategies({ includeDrafts: false });

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: HOME_FAQS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <div className="page" id="p-home">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* Minimal Hero */}
      <div className="h0">
        <div className="hc">
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "12px",
              color: "#a1a1aa",
              fontFamily: "var(--font-mono, monospace)",
              letterSpacing: "0.02em",
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: "#34d399",
                display: "inline-block",
              }}
            />
            Free Quantitative Research · Elvaris Capital
          </span>
          <h1 style={{ maxWidth: "780px" }}>
            Free trading strategies. Live signals.
          </h1>
          <p style={{ maxWidth: "560px" }}>
            Open-access XAUUSD strategies, audited backtests, and live charts—built for research and education.
          </p>
          <div className="cta" style={{ display: "flex", gap: "10px", flexWrap: "wrap", justifyContent: "center" }}>
            <Link className="pill" href="/market">
              Explore strategies
            </Link>
            <Link className="pill g" href="/chart/all">
              Open live chart →
            </Link>
          </div>
        </div>

        <div className="tband">
          <TerrainCanvas />
        </div>
      </div>

      {/* Key Numbers */}
      <AnimatedStats />

      {/* Live Strategy Catalogue Preview */}
      <section className="b" style={{ paddingTop: "56px", paddingBottom: "72px" }}>
        <div className="wrap">
          <h2>Strategies.</h2>
          <p className="lede" style={{ maxWidth: "520px" }}>
            Click any strategy to inspect its backtest report and live chart.
          </p>
          <IndexPreview initialStrategies={strategies} />
          <div style={{ marginTop: "28px" }}>
            <Link className="pill g" href="/market">
              View all strategies →
            </Link>
          </div>
        </div>
      </section>

      {/* Simple 3-Step Flow */}
      <section className="b" style={{ borderTop: "1px solid rgba(255, 255, 255, 0.07)", padding: "72px 0" }}>
        <div className="wrap">
          <h2 style={{ marginBottom: "28px" }}>How it works.</h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "20px",
            }}
          >
            <div className="st">
              <div className="n">1</div>
              <h3>Pick a strategy</h3>
              <p>Compare XAUUSD models by win rate, profit factor, and drawdown.</p>
            </div>
            <div className="st">
              <div className="n">2</div>
              <h3>Read the report</h3>
              <p>Inspect rules, historical trades, and out-of-sample backtest results.</p>
            </div>
            <div className="st">
              <div className="n">3</div>
              <h3>Watch live signals</h3>
              <p>Monitor open trade zones and alerts on the free live chart.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Concise FAQ (keeps FAQPage SEO schema) */}
      <section className="b" style={{ borderTop: "1px solid rgba(255, 255, 255, 0.07)", padding: "72px 0 96px" }}>
        <div className="wrap" style={{ maxWidth: "760px" }}>
          <h2 style={{ fontSize: "clamp(24px, 3.2vw, 34px)", marginBottom: "24px" }}>
            Common questions.
          </h2>
          {HOME_FAQS.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
          <div style={{ marginTop: "40px", textAlign: "center" }}>
            <Link className="pill" href="/market">
              Start exploring — it&apos;s free
            </Link>
            <p style={{ fontSize: "12px", color: "#52525b", marginTop: "14px" }}>
              For quantitative research and educational purposes only. Not financial advice.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
