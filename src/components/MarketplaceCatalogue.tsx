"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { StrategySeedItem, getStrategySortOrder } from "@/lib/db/seed-data";

interface Props {
  initialStrategies: StrategySeedItem[];
}

const CATEGORIES = ["All categories", "Trend", "Mean reversion", "Breakout", "Momentum", "Volatility"];

export function MarketplaceCatalogue({ initialStrategies }: Props) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All categories");
  const [sort, setSort] = useState<"order" | "win" | "pf" | "calmar" | "name">("order");

  const hasFilters = query.trim() !== "" || category !== "All categories" || sort !== "order";

  const clearFilters = () => {
    setQuery("");
    setCategory("All categories");
    setSort("order");
  };

  const filteredStrategies = useMemo(() => {
    return initialStrategies
      .filter((s) => {
        if (!category.startsWith("All") && s.category !== category) return false;
        if (query.trim()) {
          const q = query.toLowerCase().trim();
          if (
            !s.name.toLowerCase().includes(q) &&
            !s.id.toLowerCase().includes(q) &&
            !s.instrument.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (sort === "name") return a.name.localeCompare(b.name);
        if (sort === "pf") return b.metrics.profitFactor - a.metrics.profitFactor;
        if (sort === "win") return b.metrics.winRate - a.metrics.winRate;
        if (sort === "calmar") {
          const calmarA = a.metrics.calmarRatio ?? (a.metrics.maxDrawdown > 0 ? a.metrics.netReturn / a.metrics.maxDrawdown : 0);
          const calmarB = b.metrics.calmarRatio ?? (b.metrics.maxDrawdown > 0 ? b.metrics.netReturn / b.metrics.maxDrawdown : 0);
          return calmarB - calmarA;
        }
        return getStrategySortOrder(a) - getStrategySortOrder(b);
      });
  }, [initialStrategies, query, category, sort]);

  return (
    <>
      <div className="tools" style={{ marginBottom: "14px" }}>
        <input
          id="q"
          type="search"
          placeholder="Search strategies..."
          aria-label="Search strategies"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          id="cat"
          aria-label="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <select
          id="sort"
          aria-label="Sort"
          value={sort}
          onChange={(e) => setSort(e.target.value as "order" | "win" | "pf" | "calmar" | "name")}
        >
          <option value="order">Default order (Q01–Q12)</option>
          <option value="win">Win rate</option>
          <option value="pf">Profit factor</option>
          <option value="calmar">Calmar ratio</option>
          <option value="name">Name (A–Z)</option>
        </select>
      </div>

      <div className="meta" style={{ marginBottom: "20px" }}>
        <span id="count">
          {filteredStrategies.length} {filteredStrategies.length === 1 ? "strategy" : "strategies"}
        </span>
        {hasFilters && (
          <button type="button" className="chip" id="clear" onClick={clearFilters}>
            Reset
          </button>
        )}
      </div>

      <div className="grid" id="grid">
        {filteredStrategies.length > 0 ? (
          filteredStrategies.map((s) => {
            const isPython = s.implementationType === "PYTHON";
            const calmar = s.metrics.calmarRatio ?? (s.metrics.maxDrawdown > 0 ? (s.metrics.netReturn / s.metrics.maxDrawdown).toFixed(1) : "—");
            return (
              <div
                key={s.id}
                className={`card ${isPython ? "card-python" : "card-pine"}`}
                style={{ cursor: "pointer" }}
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest("a, button")) return;
                  if (isPython) {
                    router.push(`/strategies/${s.slug}`);
                  } else {
                    router.push(`/chart/${s.id}`);
                  }
                }}
              >
                <div className="row" style={{ alignItems: "center", marginBottom: "4px" }}>
                  <span style={{ fontFamily: "var(--font-mono, monospace)", fontSize: "12px", color: "#f4f4f5", fontWeight: 600 }}>
                    {s.id}
                  </span>
                  <span style={{ fontSize: "11.5px", color: "#71717a" }}>
                    {s.instrument} · {s.timeframe} · {s.category}
                  </span>
                </div>

                <h3>{s.name}</h3>
                <p style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                  {s.description}
                </p>

                <div className="mm">
                  <div>
                    Win rate<b style={{ color: "#ffffff" }}>{s.metrics.winRate}%</b>
                  </div>
                  <div>
                    Profit factor<b style={{ color: "#ffffff" }}>{s.metrics.profitFactor}</b>
                  </div>
                  <div>
                    Calmar<b style={{ color: "#ffffff" }}>{calmar}</b>
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "auto", paddingTop: "14px", gap: "8px" }}>
                  {!isPython ? (
                    <Link href={`/chart/${s.id}`} className="card-chart-link">
                      Live chart
                    </Link>
                  ) : (
                    <span style={{ fontSize: "11.5px", color: "#71717a" }}>MT5 Model</span>
                  )}
                  <Link
                    href={`/strategies/${s.slug}`}
                    className="note"
                    style={{ color: "#a1a1aa", fontWeight: 500, fontSize: "12px", textDecoration: "none" }}
                  >
                    Report →
                  </Link>
                </div>
              </div>
            );
          })
        ) : (
          <div className="empty">No strategies match those filters.</div>
        )}
      </div>
    </>
  );
}
