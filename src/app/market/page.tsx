import { connection } from "next/server";
import { db } from "@/lib/db";
import { MarketplaceCatalogue } from "@/components/MarketplaceCatalogue";
import type { Metadata } from "next";

export const instant = false;

export const metadata: Metadata = {
  title: "Free Trading Strategies & Live Signals Catalog",
  description:
    "Browse 100% free quantitative trading strategies, XAUUSD gold Pine Script models, live signal overlays, and audited backtest reports built for research and educational purposes by Elvaris Capital.",
  keywords: [
    "free trading strategies",
    "free XAUUSD strategies",
    "free gold trading signals",
    "free Pine Script v5 strategies",
    "algorithmic strategy catalog",
    "quantitative backtest reports",
  ],
  alternates: {
    canonical: "https://stratmarket.elvariscapital.in/market",
  },
};

export default async function MarketPage() {
  await connection();
  const strategies = await db.getStrategies({ includeDrafts: false });

  return (
    <div className="page" id="p-market">
      <section className="b" style={{ paddingTop: "110px", paddingBottom: "96px" }}>
        <div className="wrap">
          <h2 style={{ marginBottom: "8px" }}>Strategies.</h2>
          <p className="lede" style={{ maxWidth: "520px", marginBottom: "28px" }}>
            Free XAUUSD strategies with backtest reports and live chart signals—for research and education.
          </p>

          <MarketplaceCatalogue initialStrategies={strategies} />
        </div>
      </section>
    </div>
  );
}
